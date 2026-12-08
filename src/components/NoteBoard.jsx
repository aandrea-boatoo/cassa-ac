import { useState, useEffect, useMemo } from 'react';
import { Card, Row, Col, Form, Button, Badge } from 'react-bootstrap';
import { StickyNote, Plus, Edit2, Trash2, Check, X, Lock } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

const COLORI_POSTIT = {
    yellow: { bg: '#fff9c4', border: '#fbc02d', label: 'Giallo' },
    blue: { bg: '#e1f5fe', border: '#29b6f6', label: 'Azzurro' },
    green: { bg: '#e8f5e9', border: '#66bb6a', label: 'Verde' },
    pink: { bg: '#fce4ec', border: '#ec407a', label: 'Rosa' },
};

const formattaDataOra = (isoString) => {
    if (!isoString) return '';
    const d = new Date(isoString);
    return d.toLocaleString('it-IT', {
        day: '2-digit',
        month: '2-digit',
        year: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
    });
};

export default function NoteBoard({ ruoloAttivo, autoreNome, gruppi = [] }) {
    const [note, setNote] = useState([]);
    const [testoNuovaNota, setTestoNuovaNota] = useState('');
    const [coloreScelto, setColoreScelto] = useState('yellow');
    const [gruppoDestinazione, setGruppoDestinazione] = useState('generale');
    const [salvataggio, setSalvataggio] = useState(false);

    // Stato per modifica in-place di un post-it esistente
    const [idInModifica, setIdInModifica] = useState(null);
    const [testoModificato, setTestoModificato] = useState('');

    const isAdmin = ruoloAttivo === 'admin';

    // Carica le note dal database
    useEffect(() => {
        const fetchNote = async () => {
            let query = supabase
                .from('note')
                .select('*')
                .order('created_at', { ascending: false });

            if (!isAdmin && ruoloAttivo) {
                // Gli educatori vedono solo le note del proprio gruppo o quelle generali (escluse quelle 'admin')
                query = query.or(`gruppo_id.eq.${ruoloAttivo},gruppo_id.is.null`);
            }

            const { data, error } = await query;
            if (!error && data) {
                setNote(data);
            }
        };

        fetchNote();
    }, [isAdmin, ruoloAttivo]);

    const handleAggiungiNota = async (e) => {
        e.preventDefault();
        if (!testoNuovaNota.trim()) return;

        const gruppoIdFinale = isAdmin
            ? gruppoDestinazione === 'generale'
                ? null
                : gruppoDestinazione // può essere 'admin' oppure l'id di un gruppo
            : ruoloAttivo;

        setSalvataggio(true);
        const { data, error } = await supabase
            .from('note')
            .insert([
                {
                    gruppo_id: gruppoIdFinale,
                    testo: testoNuovaNota.trim(),
                    autore_nome: autoreNome || 'Utente',
                    colore: coloreScelto,
                },
            ])
            .select()
            .single();

        setSalvataggio(false);

        if (error) {
            alert('Errore nel salvataggio della nota: ' + error.message);
            return;
        }

        if (data) {
            setNote((prev) => [data, ...prev]);
            setTestoNuovaNota('');
        }
    };

    const avviaModifica = (nota) => {
        setIdInModifica(nota.id);
        setTestoModificato(nota.testo);
    };

    const handleSalvaModifica = async (idNota) => {
        if (!testoModificato.trim()) return;

        const { error } = await supabase
            .from('note')
            .update({ testo: testoModificato.trim() })
            .eq('id', idNota);

        if (error) {
            alert('Errore nella modifica della nota: ' + error.message);
            return;
        }

        setNote((prev) =>
            prev.map((n) => (n.id === idNota ? { ...n, testo: testoModificato.trim() } : n))
        );
        setIdInModifica(null);
        setTestoModificato('');
    };

    const handleEliminaNota = async (idNota) => {
        if (!window.confirm('Eliminare questo post-it?')) return;

        const { error } = await supabase.from('note').delete().eq('id', idNota);
        if (error) {
            alert("Errore durante l'eliminazione: " + error.message);
            return;
        }

        setNote((prev) => prev.filter((n) => n.id !== idNota));
    };

    const mappaGruppi = useMemo(() => {
        const map = {};
        gruppi.forEach((g) => {
            map[g.id] = g.nome;
        });
        return map;
    }, [gruppi]);

    // Evita di mostrare "generale" tra i gruppi nel dropdown se esiste già come gruppo
    const gruppiFiltratiDropdown = useMemo(
        () => gruppi.filter((g) => g.id !== 'generale' && g.id !== 'admin'),
        [gruppi]
    );

    return (
        <Card className="border-0 shadow-sm mt-4">
            <Card.Header className="bg-white py-3 d-flex align-items-center justify-content-between">
                <span className="fw-bold d-flex align-items-center gap-2">
                    <StickyNote size={19} className="text-warning" />
                    <span>Bacheca Note & Promemoria</span>
                </span>
                <Badge bg="light" text="dark" className="border">
                    {note.length} {note.length === 1 ? 'nota' : 'note'}
                </Badge>
            </Card.Header>

            <Card.Body>
                {/* Form compatto per aggiungere un nuovo post-it */}
                <Form onSubmit={handleAggiungiNota} className="mb-4">
                    <Row className="g-2 align-items-center">
                        <Col xs={12} md={isAdmin ? 6 : 8}>
                            <Form.Control
                                type="text"
                                size="sm"
                                placeholder="Scrivi un promemoria utile (es. Chiavi armadio, Resto da dare a Marco...)"
                                value={testoNuovaNota}
                                onChange={(e) => setTestoNuovaNota(e.target.value)}
                            />
                        </Col>

                        {isAdmin && (
                            <Col xs={6} md={2}>
                                <Form.Select
                                    size="sm"
                                    value={gruppoDestinazione}
                                    onChange={(e) => setGruppoDestinazione(e.target.value)}
                                    aria-label="Destinatario nota"
                                >
                                    <option value="generale">Tutti / Generale</option>
                                    <option value="admin">🔒 Solo Admin</option>
                                    {gruppiFiltratiDropdown.map((g) => (
                                        <option key={g.id} value={g.id}>
                                            Solo: {g.nome}
                                        </option>
                                    ))}
                                </Form.Select>
                            </Col>
                        )}

                        {/* Selettore colore post-it */}
                        <Col xs={isAdmin ? 6 : 7} md={2}>
                            <div className="d-flex align-items-center justify-content-md-center gap-2">
                                {Object.entries(COLORI_POSTIT).map(([chiave, val]) => (
                                    <button
                                        key={chiave}
                                        type="button"
                                        onClick={() => setColoreScelto(chiave)}
                                        title={val.label}
                                        aria-label={`Colore ${val.label}`}
                                        style={{
                                            width: '22px',
                                            height: '22px',
                                            borderRadius: '50%',
                                            backgroundColor: val.bg,
                                            border:
                                                coloreScelto === chiave
                                                    ? `2px solid #212529`
                                                    : `1px solid ${val.border}`,
                                            transform: coloreScelto === chiave ? 'scale(1.15)' : 'scale(1)',
                                            cursor: 'pointer',
                                        }}
                                    />
                                ))}
                            </div>
                        </Col>

                        <Col xs={isAdmin ? 12 : 5} md={2} className="d-grid">
                            <Button
                                type="submit"
                                size="sm"
                                variant="primary"
                                disabled={salvataggio || !testoNuovaNota.trim()}
                                className="d-inline-flex align-items-center justify-content-center gap-1"
                            >
                                <Plus size={16} />
                                <span>{salvataggio ? 'Salvo...' : 'Aggiungi'}</span>
                            </Button>
                        </Col>
                    </Row>
                </Form>

                {/* Griglia Post-it (4 per riga su desktop, 3 su tablet, 1-2 su mobile) */}
                {note.length === 0 ? (
                    <div className="text-center text-muted small py-3">
                        Nessuna nota in bacheca. Aggiungi il primo promemoria qui sopra.
                    </div>
                ) : (
                    <Row className="g-3">
                        {note.map((nota) => {
                            const stile = COLORI_POSTIT[nota.colore] || COLORI_POSTIT.yellow;
                            const inModifica = idInModifica === nota.id;
                            const isNotaSoloAdmin = nota.gruppo_id === 'admin';
                            const labelGruppo = isNotaSoloAdmin
                                ? 'Solo Admin'
                                : nota.gruppo_id
                                    ? mappaGruppi[nota.gruppo_id] || nota.gruppo_id
                                    : 'Tutti';

                            return (
                                <Col key={nota.id} xs={12} sm={6} md={4} lg={3}>
                                    <div
                                        className="p-3 rounded-3 shadow-sm h-100 d-flex flex-column justify-content-between"
                                        style={{
                                            backgroundColor: stile.bg,
                                            borderTop: `4px solid ${stile.border}`,
                                        }}
                                    >
                                        <div>
                                            {/* Intestazione post-it: badge visibilità + azioni */}
                                            <div className="d-flex justify-content-between align-items-center gap-1 mb-2">
                                                {isNotaSoloAdmin ? (
                                                    <Badge
                                                        bg="dark"
                                                        className="d-inline-flex align-items-center gap-1"
                                                        style={{ fontSize: '0.68rem' }}
                                                    >
                                                        <Lock size={10} />
                                                        <span>Solo Admin</span>
                                                    </Badge>
                                                ) : (
                                                    <Badge
                                                        bg="light"
                                                        text="dark"
                                                        className="border"
                                                        style={{ fontSize: '0.68rem' }}
                                                    >
                                                        {labelGruppo}
                                                    </Badge>
                                                )}

                                                {!inModifica && (
                                                    <div className="d-inline-flex gap-1">
                                                        <button
                                                            type="button"
                                                            onClick={() => avviaModifica(nota)}
                                                            className="btn btn-sm p-0 text-secondary"
                                                            title="Modifica nota"
                                                            aria-label="Modifica nota"
                                                        >
                                                            <Edit2 size={14} />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleEliminaNota(nota.id)}
                                                            className="btn btn-sm p-0 text-danger ms-1"
                                                            title="Elimina nota"
                                                            aria-label="Elimina nota"
                                                        >
                                                            <Trash2 size={14} />
                                                        </button>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Corpo della nota */}
                                            {inModifica ? (
                                                <div className="mb-2">
                                                    <Form.Control
                                                        as="textarea"
                                                        rows={3}
                                                        size="sm"
                                                        value={testoModificato}
                                                        onChange={(e) => setTestoModificato(e.target.value)}
                                                        autoFocus
                                                    />
                                                    <div className="d-flex justify-content-end gap-1 mt-2">
                                                        <Button
                                                            size="sm"
                                                            variant="outline-secondary"
                                                            onClick={() => setIdInModifica(null)}
                                                            className="py-0 px-2"
                                                        >
                                                            <X size={14} />
                                                        </Button>
                                                        <Button
                                                            size="sm"
                                                            variant="success"
                                                            onClick={() => handleSalvaModifica(nota.id)}
                                                            className="py-0 px-2"
                                                        >
                                                            <Check size={14} />
                                                        </Button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <p
                                                    className="mb-3 text-dark small"
                                                    style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}
                                                >
                                                    {nota.testo}
                                                </p>
                                            )}
                                        </div>

                                        {/* Footer post-it: autore + data/ora */}
                                        <div
                                            className="pt-2 border-top border-dark border-opacity-10 d-flex justify-content-between align-items-center text-muted"
                                            style={{ fontSize: '0.7rem' }}
                                        >
                                            <span className="fw-semibold text-truncate" style={{ maxWidth: '55%' }}>
                                                {nota.autore_nome || 'Utente'}
                                            </span>
                                            <span>{formattaDataOra(nota.created_at)}</span>
                                        </div>
                                    </div>
                                </Col>
                            );
                        })}
                    </Row>
                )}
            </Card.Body>
        </Card>
    );
}