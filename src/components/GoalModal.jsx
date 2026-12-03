import { useState, useEffect } from 'react';
import { Modal, Button, Form } from 'react-bootstrap';
import { Target, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

export default function GoalModal({ show, onHide, gruppo, setGruppi }) {
    const [titolo, setTitolo] = useState('');
    const [importoTarget, setImportoTarget] = useState('');
    const [salvataggio, setSalvataggio] = useState(false);

    const hasGoalAttivo = Number(gruppo?.goal_target || 0) > 0;

    useEffect(() => {
        if (show && gruppo) {
            setTitolo(gruppo.goal_title || '');
            setImportoTarget(hasGoalAttivo ? String(gruppo.goal_target) : '');
        }
    }, [show, gruppo, hasGoalAttivo]);

    const handleSalva = async (e) => {
        e.preventDefault();
        const targetNum = parseFloat(importoTarget);
        if (!titolo.trim() || isNaN(targetNum) || targetNum <= 0) return;

        setSalvataggio(true);
        const { error } = await supabase
            .from('gruppi')
            .update({
                goal_title: titolo.trim(),
                goal_target: targetNum,
            })
            .eq('id', gruppo.id);

        setSalvataggio(false);

        if (error) {
            alert("Errore durante il salvataggio dell'obiettivo: " + error.message);
            return;
        }

        setGruppi((prev) =>
            prev.map((g) =>
                g.id === gruppo.id
                    ? { ...g, goal_title: titolo.trim(), goal_target: targetNum }
                    : g
            )
        );
        onHide();
    };

    const handleChiudiObiettivo = async () => {
        const conferma = window.confirm(
            'Vuoi chiudere e nascondere questa raccolta fondi? I movimenti registrati resteranno comunque in cassa.'
        );
        if (!conferma) return;

        setSalvataggio(true);
        const { error } = await supabase
            .from('gruppi')
            .update({
                goal_title: '',
                goal_target: 0,
            })
            .eq('id', gruppo.id);

        setSalvataggio(false);

        if (error) {
            alert("Errore durante la chiusura dell'obiettivo: " + error.message);
            return;
        }

        setGruppi((prev) =>
            prev.map((g) =>
                g.id === gruppo.id ? { ...g, goal_title: '', goal_target: 0 } : g
            )
        );
        onHide();
    };

    return (
        <Modal show={show} onHide={onHide} centered>
            <Form onSubmit={handleSalva}>
                <Modal.Header closeButton>
                    <Modal.Title className="fs-5 fw-bold d-flex align-items-center gap-2">
                        <Target size={20} className="text-primary" />
                        <span>
                            {hasGoalAttivo ? 'Modifica Obiettivo Raccolta' : 'Avvia Raccolta Fondi'}
                        </span>
                    </Modal.Title>
                </Modal.Header>

                <Modal.Body>
                    <Form.Group className="mb-3">
                        <Form.Label className="small fw-semibold">
                            Nome dell'iniziativa / obiettivo
                        </Form.Label>
                        <Form.Control
                            type="text"
                            placeholder="Es. Campo Estivo, Mercatino di Natale, Vendita Torte..."
                            required
                            value={titolo}
                            onChange={(e) => setTitolo(e.target.value)}
                        />
                    </Form.Group>

                    <Form.Group className="mb-2">
                        <Form.Label className="small fw-semibold">Cifra da raggiungere (€)</Form.Label>
                        <Form.Control
                            type="number"
                            inputMode="decimal"
                            step="0.01"
                            min="1"
                            placeholder="Es. 300.00"
                            required
                            value={importoTarget}
                            onChange={(e) => setImportoTarget(e.target.value)}
                        />
                        <Form.Text className="text-muted small">
                            La barra di avanzamento si aggiornerà automaticamente in base al saldo attuale del gruppo.
                        </Form.Text>
                    </Form.Group>
                </Modal.Body>

                <Modal.Footer className="justify-content-between">
                    {hasGoalAttivo ? (
                        <Button
                            type="button"
                            variant="outline-danger"
                            size="sm"
                            disabled={salvataggio}
                            onClick={handleChiudiObiettivo}
                            className="d-inline-flex align-items-center gap-1"
                        >
                            <Trash2 size={15} />
                            <span>Chiudi raccolta</span>
                        </Button>
                    ) : (
                        <div />
                    )}

                    <div className="d-flex gap-2">
                        <Button variant="secondary" onClick={onHide} disabled={salvataggio}>
                            Annulla
                        </Button>
                        <Button variant="primary" type="submit" disabled={salvataggio}>
                            {salvataggio ? 'Salvataggio...' : 'Salva obiettivo'}
                        </Button>
                    </div>
                </Modal.Footer>
            </Form>
        </Modal>
    );
}