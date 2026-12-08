import { useState, useEffect, useMemo } from 'react';
import { Container, Button, Spinner, Alert } from 'react-bootstrap';
import { PlusCircle, ArrowRightLeft, Plus } from 'lucide-react';
import { supabase } from './lib/supabaseClient';

import LoginView from './components/LoginView';
import NavbarTop from './components/NavbarTop';
import AdminDashboard from './components/AdminDashboard';
import EducatoreView from './components/EducatoreView';
import MovimentiTable from './components/MovimentiTable';
import MovimentoModal from './components/MovimentoModal';
import GirocontoModal from './components/GirocontoModal';
import RimborsiTable from './components/RimborsiTable';
import NoteBoard from './components/NoteBoard';

export default function App() {
  const [session, setSession] = useState(null);
  const [profilo, setProfilo] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [gruppi, setGruppi] = useState([]);
  const [movimenti, setMovimenti] = useState([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [errore, setErrore] = useState(null);

  const [showModal, setShowModal] = useState(false);
  const [showGiroconto, setShowGiroconto] = useState(false);
  const [listaProfili, setListaProfili] = useState([]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) caricaProfiloEDati(session.user.id);
      else setAuthLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) {
        caricaProfiloEDati(session.user.id);
      } else {
        setProfilo(null);
        setGruppi([]);
        setMovimenti([]);
        setAuthLoading(false);
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  const pulisciUtente = (valore) => {
    if (!valore) return '';
    return valore.includes('@') ? valore.split('@')[0] : valore;
  }
  const caricaProfiloEDati = async (userId) => {
    setDataLoading(true);
    setErrore(null);

    try {
      const { data: profData, error: profErr } = await supabase
        .from('profili')
        .select('*')
        .eq('id', userId)
        .single();

      if (profErr) throw profErr;
      if (profData) {
        setProfilo({
          ...profData,
          nome: pulisciUtente(profData.nome || profData.email),
          email: pulisciUtente(profData.email),
        });
      }

      const [resGruppi, resMovimenti, resProfili] = await Promise.all([
        supabase.from('gruppi').select('*').order('nome', { ascending: true }),
        supabase.from('movimenti').select('*').order('data', { ascending: false }),
        supabase.from('profili').select('id, nome, email'),
      ]);

      if (resGruppi.error) throw resGruppi.error;
      if (resMovimenti.error) throw resMovimenti.error;
      if (!resProfili.error && resProfili.data) {
        setListaProfili(
          resProfili.data.map((p) => ({
            ...p,
            nome: pulisciUtente(p.nome || p.email),
            email: pulisciUtente(p.email),
          }))
        );
      }
      const gruppiFormattati = resGruppi.data
        .map((g) => ({
          id: g.id,
          nome: g.nome,
          budgetIniziale: Number(g.budget_iniziale),
          goalTitolo: g.goal_titolo,
          goalTarget: Number(g.goal_target),
          goalRaggiunti: Array.isArray(g.goal_raggiunti) ? g.goal_raggiunti : [],
        }))
        .sort((a, b) => (a.id === 'generale' ? -1 : b.id === 'generale' ? 1 : 0));

      const movimentiFormattati = resMovimenti.data.map((m) => ({
        id: m.id,
        data: m.data,
        descrizione: m.descrizione,
        importo: Number(m.importo),
        tipo: m.tipo,
        categoria: m.categoria,
        gruppoId: m.gruppo_id,
        stato: m.stato,
        autoreNome: pulisciUtente(m.autore_nome),
        rimborsoA: pulisciUtente(m.rimborso_a),
        rimborsato: m.rimborsato,
        scontrinoUrl: m.scontrino_url,
        verificato: Boolean(m.verificato),
        inGoal: Boolean(m.nel_goal),
      }));

      setGruppi(gruppiFormattati);
      setMovimenti(movimentiFormattati);
    } catch (err) {
      console.error('Errore:', err);
      setErrore('Errore nel caricamento del profilo o dei dati.');
    } finally {
      setAuthLoading(false);
      setDataLoading(false);
    }
  };

  const ruoloAttivo =
    profilo?.ruolo === 'admin' ? 'admin' : profilo?.gruppo_id || null;

  const gruppiConStats = useMemo(() => {
    return gruppi.map((gruppo) => {
      const movGruppo = movimenti.filter((m) => m.gruppoId === gruppo.id);

      const entrateEffettive = movGruppo
        .filter((m) => m.tipo === 'entrata' && m.stato === 'effettivo')
        .reduce((acc, m) => acc + m.importo, 0);

      const usciteEffettive = movGruppo
        .filter((m) => m.tipo === 'uscita' && m.stato === 'effettivo')
        .reduce((acc, m) => acc + m.importo, 0);

      const preventiviUscita = movGruppo
        .filter((m) => m.tipo === 'uscita' && m.stato === 'preventivo')
        .reduce((acc, m) => acc + m.importo, 0);

      const raccoltoGoal = movGruppo
        .filter(
          (m) =>
            m.tipo === 'entrata' &&
            m.stato === 'effettivo' &&
            m.categoria === 'Autofinanziamento'
        )
        .reduce((acc, m) => acc + m.importo, 0);

      const saldoAttuale = gruppo.budgetIniziale + entrateEffettive - usciteEffettive;

      return {
        ...gruppo,
        entrateEffettive,
        usciteEffettive,
        preventiviUscita,
        raccoltoGoal,
        saldoAttuale,
        saldoPrevisionale: saldoAttuale - preventiviUscita,
      };
    });
  }, [gruppi, movimenti]);

  if (authLoading) {
    return (
      <div className="min-vh-100 d-flex justify-content-center align-items-center bg-light">
        <Spinner animation="border" variant="primary" />
      </div>
    );
  }

  if (!session) {
    return <LoginView />;
  }

  const gruppoAttivo = gruppiConStats.find((g) => g.id === ruoloAttivo);

  return (
    <div className="bg-light min-vh-100 pb-5">
      <NavbarTop profilo={profilo} />

      <Container className='pb-5 mb-4'>
        {errore && <Alert variant="danger">{errore}</Alert>}

        {profilo && profilo.ruolo === 'educatore' && !profilo.gruppo_id && (
          <Alert variant="warning">
            Il tuo account non è ancora stato associato a nessun gruppo. Contatta il
            tesoriere per l'abilitazione.
          </Alert>
        )}

        {dataLoading ? (
          <div className="text-center py-5">
            <Spinner animation="border" variant="primary" />
            <p className="text-muted mt-2">Caricamento contabilità...</p>
          </div>
        ) : (
          ruoloAttivo && (
            <>
              <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
                <div>
                  <h2 className="fw-bold mb-0">
                    {ruoloAttivo === 'admin' ? 'Cruscotto Tesoreria AC' : gruppoAttivo?.nome}
                  </h2>
                  <p className="text-muted mb-0 small">
                    {ruoloAttivo === 'admin'
                      ? 'Visione completa di cassa centrale, fondi gruppi e preventivi'
                      : 'Gestione cassa di gruppo, spese e obiettivi di raccolta fondi'}
                  </p>
                </div>

                <div className="d-flex flex-wrap gap-2">
                  {ruoloAttivo === 'admin' && (
                    <Button
                      variant="outline-primary"
                      size="lg"
                      className="d-flex align-items-center gap-2 shadow-sm"
                      onClick={() => setShowGiroconto(true)}
                    >
                      <ArrowRightLeft size={20} />
                      <span>Sposta Fondi</span>
                    </Button>
                  )}

                  <Button
                    variant="primary"
                    size="lg"
                    className="d-flex align-items-center gap-2 shadow-sm"
                    onClick={() => setShowModal(true)}
                  >
                    <PlusCircle size={20} />
                    <span>Nuovo Movimento / Preventivo</span>
                  </Button>
                </div>
              </div>

              {ruoloAttivo === 'admin' ? (
                <AdminDashboard gruppi={gruppi} movimenti={movimenti} />
              ) : (
                <EducatoreView
                  gruppo={gruppi.find((g) => g.id === ruoloAttivo)}
                  movimentiGruppo={movimenti.filter((m) => m.gruppoId === ruoloAttivo)}
                  setGruppi={setGruppi}
                  setMovimenti={setMovimenti}
                />
              )}

              <RimborsiTable
                movimenti={movimenti}
                setMovimenti={setMovimenti}
                gruppi={gruppi}
                ruoloAttivo={ruoloAttivo}
              />

              <MovimentiTable
                movimenti={movimenti}
                setMovimenti={setMovimenti}
                gruppi={gruppi}
                ruoloAttivo={ruoloAttivo}
                listaProfili={listaProfili}
              />
              <NoteBoard
                ruoloAttivo={ruoloAttivo}
                autoreNome={profilo?.nome}
                gruppi={gruppi}
              />
            </>
          )
        )}
      </Container>

      <Button
        variant="primary"
        onClick={() => setShowModal(true)}
        aria-label="Registra nuovo movimento"
        className="d-md-none position-fixed rounded-circle shadow-lg d-flex align-items-center justify-content-center"
        style={{
          bottom: '22px',
          right: '22px',
          width: '58px',
          height: '58px',
          zIndex: 1030,
        }}
      >
        <Plus size={28} />
      </Button>

      <MovimentoModal
        show={showModal}
        onHide={() => setShowModal(false)}
        setMovimenti={setMovimenti}
        gruppi={gruppi}
        ruoloAttivo={ruoloAttivo}
        profilo={profilo}
        listaProfili={listaProfili}
      />

      <GirocontoModal
        show={showGiroconto}
        onHide={() => setShowGiroconto(false)}
        gruppi={gruppi}
        setMovimenti={setMovimenti}
        profilo={profilo}
      />
    </div>
  );
}