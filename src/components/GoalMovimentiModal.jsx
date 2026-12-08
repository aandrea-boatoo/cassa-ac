import { useMemo, useState } from 'react';
import { Modal, Button, Form, Badge } from 'react-bootstrap';
import { Target, CheckSquare, Square, RotateCcw } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

export default function GoalMovimentiModal({
    show,
    onHide,
    gruppo,
    movimentiGruppo = [],
    setMovimenti,
}) {
    const [aggiornamentoId, setAggiornamentoId] = useState(null);
    const [resetInCorso, setResetInCorso] = useState(false);

    const movimentiEffettivi = useMemo(
        () =>
            movimentiGruppo
                .filter((m) => m.stato === 'effettivo')
                .sort((a, b) => new Date(b.data) - new Date(a.data)),
        [movimentiGruppo]
    );

    const { totaleNettoGoal, numeroSelezionati } = useMemo(() => {
        const selezionati = movimentiEffettivi.filter((m) => m.inGoal);
        const netto = selezionati.reduce(
            (acc, m) => (m.tipo === 'entrata' ? acc + m.importo : acc - m.importo),
            0
        );
        return {
            totaleNettoGoal: netto,
            numeroSelezionati: selezionati.length,
        };
    }, [movimentiEffettivi]);

    const handleToggleMovimento = async (movimento) => {
        if (aggiornamentoId === movimento.id) return;

        const nuovoValore = !movimento.inGoal;
        setAggiornamentoId(movimento.id);

        const { error } = await supabase
            .from('movimenti')
            .update({ nel_goal: nuovoValore })
            .eq('id', movimento.id);

        setAggiornamentoId(null);

        if (error) {
            alert('Errore aggiornamento obiettivo: ' + error.message);
            return;
        }

        setMovimenti((prev) =>
            prev.map((m) =>
                m.id === movimento.id ? { ...m, inGoal: nuovoValore } : m
            )
        );
    };

    const handleScollegaTutti = async () => {
        if (numeroSelezionati === 0) return;
        if (
            !window.confirm(
                'Vuoi scollegare tutti i movimenti attuali da questo obiettivo per ripartire da zero?'
            )
        ) {
            return;
        }

        setResetInCorso(true);
        const { error } = await supabase
            .from('movimenti')
            .update({ nel_goal: false })
            .eq('gruppo_id', gruppo.id)
            .eq('nel_goal', true);

        setResetInCorso(false);

        if (error) {
            alert("Errore durante l'azzeramento: " + error.message);
            return;
        }

        setMovimenti((prev) =>
            prev.map((m) =>
                m.gruppoId === gruppo.id ? { ...m, inGoal: false } : m
            )
        );
    };

    if (!gruppo) return null;

    const target = Number(gruppo.goalTarget ?? gruppo.goal_target ?? 0);

    return (
        <Modal show={show} onHide={onHide} centered scrollable>
            <Modal.Header closeButton>
                <Modal.Title className="fs-6 fw-bold d-flex align-items-center gap-2">
                    <Target size={18} className="text-primary" />
                    <span>Movimenti nell'Obiettivo</span>
                </Modal.Title>
            </Modal.Header>

            {/* Riepilogo fisso in alto comodo da mobile */}
            <div className="bg-light px-3 py-2 border-bottom d-flex justify-content-between align-items-center">
                <div>
                    <div className="small text-muted">Netto collegato ({numeroSelezionati})</div>
                    <div className="fw-bold fs-5 text-primary">
                        € {Math.max(0, totaleNettoGoal).toFixed(2)}{' '}
                        <span className="small fw-normal text-muted">
                            / € {target.toFixed(2)}
                        </span>
                    </div>
                </div>

                {numeroSelezionati > 0 && (
                    <Button
                        size="sm"
                        variant="outline-secondary"
                        onClick={handleScollegaTutti}
                        disabled={resetInCorso}
                        className="d-inline-flex align-items-center gap-1"
                    >
                        <RotateCcw size={13} />
                        <span>Azzera</span>
                    </Button>
                )}
            </div>

            <Modal.Body className="p-0">
                {movimentiEffettivi.length === 0 ? (
                    <div className="text-center text-muted small py-4 px-3">
                        Nessun movimento effettivo registrato per questo gruppo.
                    </div>
                ) : (
                    <div className="list-group list-group-flush">
                        {movimentiEffettivi.map((m) => {
                            const attivo = Boolean(m.inGoal);
                            return (
                                <button
                                    key={m.id}
                                    type="button"
                                    onClick={() => handleToggleMovimento(m)}
                                    disabled={aggiornamentoId === m.id}
                                    className={`list-group-item list-group-item-action d-flex align-items-center gap-3 py-3 px-3 text-start ${attivo ? 'bg-primary bg-opacity-10' : ''
                                        }`}
                                >
                                    <div className="flex-shrink-0 text-primary">
                                        {attivo ? (
                                            <CheckSquare size={22} />
                                        ) : (
                                            <Square size={22} className="text-muted" />
                                        )}
                                    </div>

                                    <div className="flex-grow-1 min-w-0">
                                        <div className="fw-semibold text-dark text-truncate">
                                            {m.descrizione}
                                        </div>
                                        <div className="d-flex align-items-center gap-2 small text-muted">
                                            <span>{m.data}</span>
                                            <Badge bg="secondary" className="bg-opacity-10 text-secondary">
                                                {m.categoria}
                                            </Badge>
                                        </div>
                                    </div>

                                    <div
                                        className={`fw-bold text-nowrap ${m.tipo === 'entrata' ? 'text-success' : 'text-danger'
                                            }`}
                                    >
                                        {m.tipo === 'entrata' ? '+' : '-'} € {m.importo.toFixed(2)}
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                )}
            </Modal.Body>

            <Modal.Footer>
                <Button variant="primary" onClick={onHide} className="w-100">
                    Fatto
                </Button>
            </Modal.Footer>
        </Modal>
    );
}