import { useState, useEffect } from 'react';
import { Modal, Button, Form } from 'react-bootstrap';
import { Target, Trash2, Trophy } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

export default function GoalModal({
    show,
    onHide,
    gruppo,
    setGruppi,
    setMovimenti,
    raccoltiAttuali = 0,
}) {
    const [titolo, setTitolo] = useState('');
    const [target, setTarget] = useState('');
    const [salvataggio, setSalvataggio] = useState(false);

    const targetEsistente = Number(gruppo?.goalTarget ?? gruppo?.goal_target ?? 0);
    const isModifica = targetEsistente > 0;

    useEffect(() => {
        if (show && gruppo) {
            setTitolo(gruppo.goalTitolo ?? gruppo.goal_titolo ?? '');
            setTarget(targetEsistente > 0 ? String(targetEsistente) : '');
        }
    }, [show, gruppo, targetEsistente]);

    const scollegaMovimentiDelGruppo = async () => {
        await supabase
            .from('movimenti')
            .update({ nel_goal: false })
            .eq('gruppo_id', gruppo.id)
            .eq('nel_goal', true);

        if (setMovimenti) {
            setMovimenti((prev) =>
                prev.map((m) =>
                    m.gruppoId === gruppo.id ? { ...m, inGoal: false } : m
                )
            );
        }
    };

    // Salva o modifica l'obiettivo attivo
    const handleSubmit = async (e) => {
        e.preventDefault();
        const targetNum = parseFloat(target);
        if (!titolo.trim() || isNaN(targetNum) || targetNum <= 0) return;

        setSalvataggio(true);
        const { error } = await supabase
            .from('gruppi')
            .update({
                goal_titolo: titolo.trim(),
                goal_target: targetNum,
            })
            .eq('id', gruppo.id);

        setSalvataggio(false);

        if (error) {
            alert('Errore durante il salvataggio: ' + error.message);
            return;
        }

        setGruppi((prev) =>
            prev.map((g) =>
                g.id === gruppo.id
                    ? { ...g, goalTitolo: titolo.trim(), goalTarget: targetNum }
                    : g
            )
        );
        onHide();
    };

    // Elimina completamente l'obiettivo come se non ci fosse mai stato
    const handleEliminaCompletamente = async () => {
        if (
            !window.confirm(
                'Vuoi eliminare definitivamente questo obiettivo? Sparirà completamente senza lasciare traccia.'
            )
        ) {
            return;
        }

        setSalvataggio(true);
        const { error } = await supabase
            .from('gruppi')
            .update({
                goal_titolo: null,
                goal_target: null,
            })
            .eq('id', gruppo.id);

        if (error) {
            setSalvataggio(false);
            alert("Errore durante l'eliminazione: " + error.message);
            return;
        }

        await scollegaMovimentiDelGruppo();
        setSalvataggio(false);

        setGruppi((prev) =>
            prev.map((g) =>
                g.id === gruppo.id ? { ...g, goalTitolo: null, goalTarget: 0 } : g
            )
        );
        onHide();
    };

    // Archivia l'obiettivo tra quelli raggiunti
    const handleSegnaRaggiunto = async () => {
        if (
            !window.confirm(
                'Segnare questo obiettivo come raggiunto e archiviarlo nello storico del gruppo?'
            )
        ) {
            return;
        }

        const storicoAttuale = Array.isArray(gruppo.goalRaggiunti)
            ? gruppo.goalRaggiunti
            : [];

        const nuovoTraguardo = {
            id: Date.now().toString(),
            titolo: titolo.trim() || gruppo.goalTitolo || 'Obiettivo',
            target: targetEsistente,
            raccolti: Math.max(0, raccoltiAttuali),
            dataRaggiungimento: new Date().toISOString().split('T')[0],
        };

        const nuovoStorico = [nuovoTraguardo, ...storicoAttuale];

        setSalvataggio(true);
        const { error } = await supabase
            .from('gruppi')
            .update({
                goal_titolo: null,
                goal_target: null,
                goal_raggiunti: nuovoStorico,
            })
            .eq('id', gruppo.id);

        if (error) {
            setSalvataggio(false);
            alert("Errore durante l'archiviazione: " + error.message);
            return;
        }

        await scollegaMovimentiDelGruppo();
        setSalvataggio(false);

        setGruppi((prev) =>
            prev.map((g) =>
                g.id === gruppo.id
                    ? {
                        ...g,
                        goalTitolo: null,
                        goalTarget: 0,
                        goalRaggiunti: nuovoStorico,
                    }
                    : g
            )
        );
        onHide();
    };

    return (
        <Modal show={show} onHide={onHide} centered>
            <Form onSubmit={handleSubmit}>
                <Modal.Header closeButton>
                    <Modal.Title className="fs-5 fw-bold d-flex align-items-center gap-2">
                        <Target size={20} className="text-primary" />
                        <span>
                            {isModifica ? 'Gestisci Obiettivo' : 'Nuovo Obiettivo Raccolta Fondi'}
                        </span>
                    </Modal.Title>
                </Modal.Header>

                <Modal.Body>
                    <Form.Group className="mb-3">
                        <Form.Label className="small fw-semibold">Titolo obiettivo</Form.Label>
                        <Form.Control
                            type="text"
                            placeholder="Es. Campo Estivo, Nuovi Giochi, Pellegrinaggio..."
                            required
                            value={titolo}
                            onChange={(e) => setTitolo(e.target.value)}
                        />
                    </Form.Group>

                    <Form.Group className="mb-3">
                        <Form.Label className="small fw-semibold">
                            Importo da raggiungere (€)
                        </Form.Label>
                        <Form.Control
                            type="number"
                            inputMode="decimal"
                            step="0.01"
                            min="1"
                            placeholder="Es. 300.00"
                            required
                            value={target}
                            onChange={(e) => setTarget(e.target.value)}
                        />
                    </Form.Group>

                    {isModifica && (
                        <div className="pt-3 mt-3 border-top d-flex flex-column gap-2">
                            <Button
                                type="button"
                                variant="outline-success"
                                size="sm"
                                onClick={handleSegnaRaggiunto}
                                disabled={salvataggio}
                                className="d-inline-flex align-items-center justify-content-center gap-2"
                            >
                                <Trophy size={15} />
                                <span>Segna come raggiunto</span>
                            </Button>

                            <Button
                                type="button"
                                variant="outline-danger"
                                size="sm"
                                onClick={handleEliminaCompletamente}
                                disabled={salvataggio}
                                className="d-inline-flex align-items-center justify-content-center gap-2"
                            >
                                <Trash2 size={15} />
                                <span>Elimina obiettivo</span>
                            </Button>
                        </div>
                    )}
                </Modal.Body>

                <Modal.Footer>
                    <Button variant="secondary" onClick={onHide} disabled={salvataggio}>
                        Annulla
                    </Button>
                    <Button variant="primary" type="submit" disabled={salvataggio}>
                        {salvataggio
                            ? 'Salvataggio...'
                            : isModifica
                                ? 'Salva'
                                : 'Avvia obiettivo'}
                    </Button>
                </Modal.Footer>
            </Form>
        </Modal>
    );
}