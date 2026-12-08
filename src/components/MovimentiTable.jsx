import { useState } from 'react';
import { Card, Table, Badge, Button, Form, Modal } from 'react-bootstrap';
import {
    CheckCircle2,
    Clock,
    Check,
    X,
    Trash2,
    Receipt,
    ExternalLink,
    ListChecks,
    Edit3,
} from 'lucide-react';
import MovimentoModal from './MovimentoModal';
import { supabase } from '../lib/supabaseClient';

export default function MovimentiTable({
    movimenti,
    setMovimenti,
    gruppi,
    ruoloAttivo,
    listaProfili = [],
}) {
    const [filtroGruppoAdmin, setFiltroGruppoAdmin] = useState('tutti');
    const [modalitaVerifica, setModalitaVerifica] = useState(false);
    const [soloDaVerificare, setSoloDaVerificare] = useState(false);
    const [aggiornamentoId, setAggiornamentoId] = useState(null);
    const [scontrinoAperto, setScontrinoAperto] = useState(null);
    const [movimentoInModifica, setMovimentoInModifica] = useState(null);

    const isAdmin = ruoloAttivo === 'admin';

    const handleToggleVerifica = async (movimento) => {
        if (!isAdmin || movimento.stato !== 'effettivo') return;

        const nuovoStato = !movimento.verificato;
        setAggiornamentoId(movimento.id);

        const { error } = await supabase
            .from('movimenti')
            .update({ verificato: nuovoStato })
            .eq('id', movimento.id);

        setAggiornamentoId(null);

        if (error) {
            alert('Errore durante la verifica: ' + error.message);
            return;
        }

        setMovimenti((prev) =>
            prev.map((m) =>
                m.id === movimento.id ? { ...m, verificato: nuovoStato } : m
            )
        );
    };

    const handleConfermaPreventivo = async (idMovimento) => {
        const { error } = await supabase
            .from('movimenti')
            .update({ stato: 'effettivo' })
            .eq('id', idMovimento);

        if (error) {
            alert('Errore nella conferma: ' + error.message);
            return;
        }

        setMovimenti((prev) =>
            prev.map((m) => (m.id === idMovimento ? { ...m, stato: 'effettivo' } : m))
        );
    };

    const handleEliminaMovimento = async (movimento, isPreventivo = false) => {
        const messaggio = isPreventivo
            ? 'Vuoi rifiutare ed eliminare questo preventivo?'
            : 'Sei sicuro di voler eliminare definitivamente questo movimento?';

        if (!window.confirm(messaggio)) return;

        if (movimento.scontrinoUrl) {
            const parti = movimento.scontrinoUrl.split('/scontrini/');
            if (parti[1]) {
                await supabase.storage.from('scontrini').remove([parti[1]]);
            }
        }

        const { error } = await supabase
            .from('movimenti')
            .delete()
            .eq('id', movimento.id);

        if (error) {
            alert("Errore durante l'eliminazione: " + error.message);
            return;
        }

        setMovimenti((prev) => prev.filter((m) => m.id !== movimento.id));
    };

    const toggleModalitaVerifica = () => {
        setModalitaVerifica((prev) => {
            const prossimo = !prev;
            if (!prossimo) setSoloDaVerificare(false);
            return prossimo;
        });
    };

    const movimentiVisibili = movimenti
        .filter((m) => {
            if (!isAdmin) return m.gruppoId === ruoloAttivo;
            if (filtroGruppoAdmin !== 'tutti' && m.gruppoId !== filtroGruppoAdmin) {
                return false;
            }
            if (modalitaVerifica && soloDaVerificare) {
                return m.stato === 'effettivo' && !m.verificato;
            }
            return true;
        })
        .sort((a, b) => new Date(b.data) - new Date(a.data));

    const renderAzioni = (m) => (
        <div className="d-inline-flex gap-1">
            {isAdmin && !modalitaVerifica && (
                <Button
                    size="sm"
                    variant="outline-secondary"
                    onClick={() => setMovimentoInModifica(m)}
                    title="Modifica movimento"
                    aria-label="Modifica movimento"
                >
                    <Edit3 size={16} />
                </Button>
            )}
            {m.scontrinoUrl && (
                <Button
                    size="sm"
                    variant="outline-primary"
                    onClick={() => setScontrinoAperto(m)}
                    title="Visualizza scontrino / ricevuta"
                    aria-label="Visualizza scontrino"
                >
                    <Receipt size={16} />
                </Button>
            )}

            {m.stato === 'preventivo' ? (
                <>
                    <Button
                        size="sm"
                        variant="success"
                        onClick={() => handleConfermaPreventivo(m.id)}
                        title="Approva preventivo e rendilo effettivo"
                        aria-label="Approva preventivo"
                    >
                        <Check size={16} />
                    </Button>
                    <Button
                        size="sm"
                        variant="outline-danger"
                        onClick={() => handleEliminaMovimento(m, true)}
                        title="Non approvare ed elimina preventivo"
                        aria-label="Rifiuta preventivo"
                    >
                        <X size={16} />
                    </Button>
                </>
            ) : (
                isAdmin &&
                !modalitaVerifica && (
                    <Button
                        size="sm"
                        variant="outline-danger"
                        onClick={() => handleEliminaMovimento(m, false)}
                        title="Elimina movimento"
                        aria-label="Elimina movimento"
                    >
                        <Trash2 size={16} />
                    </Button>
                )
            )}
        </div>
    );

    return (
        <>
            <Card className="border-0 shadow-sm">
                <Card.Header className="bg-white py-3">
                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                        <span className="fw-bold">Registro Movimenti & Preventivi</span>

                        {isAdmin && (
                            <div className="d-flex col-12 col-md-3 align-items-center gap-2">
                                <Button
                                    size="sm"
                                    variant={modalitaVerifica ? 'primary' : 'outline-secondary'}
                                    onClick={toggleModalitaVerifica}
                                    className="d-inline-flex align-items-center gap-1 text-nowrap"
                                >
                                    <ListChecks size={16} />
                                    <span>{modalitaVerifica ? 'Fine verifica' : 'Verifica conti'}</span>
                                </Button>

                                <Form.Select
                                    size="sm"
                                    style={{ maxWidth: '190px' }}
                                    value={filtroGruppoAdmin}
                                    onChange={(e) => setFiltroGruppoAdmin(e.target.value)}
                                >
                                    <option value="tutti">Tutti i gruppi</option>
                                    {gruppi.map((g) => (
                                        <option key={g.id} value={g.id}>
                                            Solo: {g.nome}
                                        </option>
                                    ))}
                                </Form.Select>
                            </div>
                        )}
                    </div>

                    {/* Barra secondaria visibile solo durante la Modalità Verifica */}
                    {isAdmin && modalitaVerifica && (
                        <div className="mt-2 pt-2 border-top d-flex justify-content-between align-items-center">
                            <span className="small text-primary fw-medium">
                                Spunta i movimenti effettivi già controllati
                            </span>
                            <Form.Check
                                type="switch"
                                id="switch-solo-da-verificare"
                                label="Solo da verificare"
                                className="small fw-semibold mb-0"
                                checked={soloDaVerificare}
                                onChange={(e) => setSoloDaVerificare(e.target.checked)}
                            />
                        </div>
                    )}
                </Card.Header>

                {/* VISTA MOBILE: Lista a Schede compatte (sotto 768px) */}
                <div className="d-md-none">
                    {movimentiVisibili.length === 0 ? (
                        <div className="text-center text-muted py-4 px-3">
                            {modalitaVerifica && soloDaVerificare
                                ? 'Tutti i movimenti filtrati risultano già verificati!'
                                : 'Nessun movimento registrato.'}
                        </div>
                    ) : (
                        movimentiVisibili.map((m) => {
                            const nomeGruppo =
                                gruppi.find((g) => g.id === m.gruppoId)?.nome || m.gruppoId;
                            const isPreventivo = m.stato === 'preventivo';
                            const isVerificatoAdmin = isAdmin && !isPreventivo && m.verificato;

                            let bgCard = 'bg-white';
                            if (isPreventivo) bgCard = 'bg-warning bg-opacity-10';
                            else if (isVerificatoAdmin) bgCard = 'bg-success bg-opacity-10';

                            return (
                                <div key={m.id} className={`p-3 border-bottom ${bgCard}`}>
                                    <div className="d-flex align-items-start gap-2">
                                        {/* Checkbox verifica visibile solo in modalità verifica su movimenti effettivi */}
                                        {isAdmin && modalitaVerifica && (
                                            <div className="pt-1">
                                                {!isPreventivo ? (
                                                    <Form.Check
                                                        type="checkbox"
                                                        checked={!!m.verificato}
                                                        disabled={aggiornamentoId === m.id}
                                                        onChange={() => handleToggleVerifica(m)}
                                                        aria-label={`Verifica ${m.descrizione}`}
                                                        style={{ transform: 'scale(1.25)' }}
                                                    />
                                                ) : (
                                                    <span style={{ display: 'inline-block', width: '16px' }} />
                                                )}
                                            </div>
                                        )}

                                        <div className="flex-grow-1">
                                            {/* Riga 1: Descrizione + Importo */}
                                            <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                                                <div className="fw-semibold text-dark lh-sm">
                                                    {m.descrizione}
                                                </div>
                                                <div
                                                    className={`fw-bold text-nowrap fs-6 ${m.tipo === 'entrata' ? 'text-success' : 'text-danger'
                                                        }`}
                                                >
                                                    {m.tipo === 'entrata' ? '+' : '-'} € {m.importo.toFixed(2)}
                                                </div>
                                            </div>

                                            {/* Riga 2: Badge */}
                                            <div className="d-flex flex-wrap align-items-center gap-1 mb-2">
                                                <span className="badge bg-secondary bg-opacity-10 text-secondary">
                                                    {m.categoria}
                                                </span>

                                                {isAdmin && (
                                                    <Badge bg="light" text="dark" className="border">
                                                        {nomeGruppo}
                                                    </Badge>
                                                )}

                                                {isPreventivo && (
                                                    <Badge
                                                        bg="warning"
                                                        text="dark"
                                                        className="d-inline-flex align-items-center gap-1"
                                                    >
                                                        <Clock size={11} /> Preventivo
                                                    </Badge>
                                                )}

                                                {m.rimborsoA && !m.rimborsato && (
                                                    <Badge bg="warning" text="dark">
                                                        Rimborso: {m.rimborsoA}
                                                    </Badge>
                                                )}

                                                {m.rimborsoA && m.rimborsato && (
                                                    <Badge bg="light" text="muted" className="border">
                                                        Rimborsato ({m.rimborsoA})
                                                    </Badge>
                                                )}
                                            </div>

                                            {/* Riga 3: Data / Autore + Azioni */}
                                            <div className="d-flex justify-content-between align-items-center pt-1">
                                                <small className="text-muted" style={{ fontSize: '0.75rem' }}>
                                                    {m.data}
                                                    {m.autoreNome ? ` • ${m.autoreNome}` : ''}
                                                </small>
                                                {renderAzioni(m)}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                {/* VISTA DESKTOP / TABLET: Tabella classica (da 768px in su) */}
                <div className="d-none d-md-block">
                    <Table responsive hover className="mb-0 align-middle">
                        <thead className="table-light small text-uppercase">
                            <tr>
                                {isAdmin && modalitaVerifica && (
                                    <th style={{ width: '42px' }} className="text-center">
                                        Ok
                                    </th>
                                )}
                                {isAdmin && <th>Data</th>}
                                {isAdmin && <th>Gruppo</th>}
                                <th>Descrizione</th>
                                <th>Categoria</th>
                                {isAdmin && <th>Stato</th>}
                                <th className="text-end">Importo</th>
                                <th className="text-end">Azioni</th>
                            </tr>
                        </thead>
                        <tbody>
                            {movimentiVisibili.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={isAdmin ? (modalitaVerifica ? 8 : 7) : 4}
                                        className="text-center text-muted py-4"
                                    >
                                        {modalitaVerifica && soloDaVerificare
                                            ? 'Tutti i movimenti filtrati risultano già verificati!'
                                            : 'Nessun movimento registrato.'}
                                    </td>
                                </tr>
                            ) : (
                                movimentiVisibili.map((m) => {
                                    const nomeGruppo =
                                        gruppi.find((g) => g.id === m.gruppoId)?.nome || m.gruppoId;
                                    const isPreventivo = m.stato === 'preventivo';
                                    const isVerificatoAdmin = isAdmin && !isPreventivo && m.verificato;

                                    let rowClass = '';
                                    if (isPreventivo) rowClass = 'table-warning';
                                    else if (isVerificatoAdmin) rowClass = 'table-success';

                                    return (
                                        <tr key={m.id} className={rowClass}>
                                            {isAdmin && modalitaVerifica && (
                                                <td className="text-center">
                                                    {!isPreventivo ? (
                                                        <Form.Check
                                                            type="checkbox"
                                                            checked={!!m.verificato}
                                                            disabled={aggiornamentoId === m.id}
                                                            onChange={() => handleToggleVerifica(m)}
                                                            aria-label={`Verifica ${m.descrizione}`}
                                                        />
                                                    ) : (
                                                        <span className="text-muted small">—</span>
                                                    )}
                                                </td>
                                            )}

                                            {isAdmin && <td className="small text-muted">{m.data}</td>}

                                            {isAdmin && (
                                                <td>
                                                    <Badge bg="light" text="dark" className="border">
                                                        {nomeGruppo}
                                                    </Badge>
                                                </td>
                                            )}

                                            <td className="fw-medium">
                                                <div>{m.descrizione}</div>
                                                <div className="d-flex flex-wrap align-items-center gap-2 mt-1">
                                                    {m.autoreNome && (
                                                        <span
                                                            className="text-muted small"
                                                            style={{ fontSize: '0.75rem' }}
                                                        >
                                                            Da: {m.autoreNome}
                                                        </span>
                                                    )}
                                                    {m.rimborsoA && !m.rimborsato && (
                                                        <Badge bg="warning" text="dark" style={{ fontSize: '0.7rem' }}>
                                                            Rimborso: {m.rimborsoA}
                                                        </Badge>
                                                    )}
                                                    {m.rimborsoA && m.rimborsato && (
                                                        <Badge
                                                            bg="light"
                                                            text="muted"
                                                            className="border"
                                                            style={{ fontSize: '0.7rem' }}
                                                        >
                                                            Rimborsato a: {m.rimborsoA}
                                                        </Badge>
                                                    )}
                                                </div>
                                            </td>

                                            <td>
                                                <span className="badge bg-secondary bg-opacity-10 text-secondary">
                                                    {m.categoria}
                                                </span>
                                            </td>

                                            {isAdmin && (
                                                <td>
                                                    {m.stato === 'effettivo' ? (
                                                        <Badge
                                                            bg="success"
                                                            className="d-inline-flex align-items-center gap-1"
                                                        >
                                                            <CheckCircle2 size={12} /> Effettivo
                                                        </Badge>
                                                    ) : (
                                                        <Badge
                                                            bg="warning"
                                                            text="dark"
                                                            className="d-inline-flex align-items-center gap-1"
                                                        >
                                                            <Clock size={12} /> Preventivo
                                                        </Badge>
                                                    )}
                                                </td>
                                            )}

                                            <td
                                                className={`text-end fw-bold text-nowrap ${m.tipo === 'entrata' ? 'text-success' : 'text-danger'
                                                    }`}
                                            >
                                                {m.tipo === 'entrata' ? '+' : '-'} € {m.importo.toFixed(2)}
                                            </td>

                                            <td className="text-end text-nowrap">{renderAzioni(m)}</td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </Table>
                </div>
            </Card>

            {/* Modale anteprima scontrino */}
            <Modal
                show={!!scontrinoAperto}
                onHide={() => setScontrinoAperto(null)}
                centered
                size="lg"
            >
                <Modal.Header closeButton>
                    <Modal.Title className="fs-6 fw-bold">
                        {scontrinoAperto?.descrizione} — € {scontrinoAperto?.importo.toFixed(2)}
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body className="text-center bg-dark bg-opacity-10 p-3">
                    {scontrinoAperto?.scontrinoUrl && (
                        <img
                            src={scontrinoAperto.scontrinoUrl}
                            alt="Scontrino allegato"
                            className="img-fluid rounded shadow-sm"
                            style={{ maxHeight: '70vh' }}
                        />
                    )}
                </Modal.Body>
                <Modal.Footer className="justify-content-between">
                    <span className="small text-muted">
                        Data: {scontrinoAperto?.data}
                        {scontrinoAperto?.autoreNome
                            ? ` • Inserito da ${scontrinoAperto.autoreNome}`
                            : ''}
                    </span>
                    <div className="d-flex gap-2">
                        <Button
                            variant="outline-primary"
                            size="sm"
                            href={scontrinoAperto?.scontrinoUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="d-inline-flex align-items-center gap-1"
                        >
                            <ExternalLink size={14} /> Apri originale
                        </Button>
                        <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setScontrinoAperto(null)}
                        >
                            Chiudi
                        </Button>
                    </div>
                </Modal.Footer>
            </Modal>

            {/* Modale modifica movimento (solo Admin) */}
            {isAdmin && (
                <MovimentoModal
                    show={Boolean(movimentoInModifica)}
                    onHide={() => setMovimentoInModifica(null)}
                    gruppi={gruppi}
                    ruoloAttivo={ruoloAttivo}
                    listaProfili={listaProfili}
                    setMovimenti={setMovimenti}
                    movimentoDaModificare={movimentoInModifica}
                />
            )}
        </>
    );
}