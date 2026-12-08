import { useState, useEffect } from 'react';
import { Modal, Button, Form, Alert } from 'react-bootstrap';
import { KeyRound, CheckCircle2 } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

export default function CambiaPasswordModal({ show, onHide }) {
    const [nuovaPassword, setNuovaPassword] = useState('');
    const [confermaPassword, setConfermaPassword] = useState('');
    const [errore, setErrore] = useState('');
    const [successo, setSuccesso] = useState(false);
    const [salvataggio, setSalvataggio] = useState(false);

    useEffect(() => {
        if (show) {
            setNuovaPassword('');
            setConfermaPassword('');
            setErrore('');
            setSuccesso(false);
        }
    }, [show]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrore('');

        if (nuovaPassword.length < 6) {
            setErrore('La password deve contenere almeno 6 caratteri.');
            return;
        }

        if (nuovaPassword !== confermaPassword) {
            setErrore('Le due password non coincidono.');
            return;
        }

        setSalvataggio(true);
        const { error } = await supabase.auth.updateUser({
            password: nuovaPassword,
        });
        setSalvataggio(false);

        if (error) {
            setErrore('Errore durante il cambio password: ' + error.message);
            return;
        }

        setSuccesso(true);
        setTimeout(() => {
            onHide();
        }, 1500);
    };

    return (
        <Modal show={show} onHide={onHide} centered>
            <Form onSubmit={handleSubmit}>
                <Modal.Header closeButton>
                    <Modal.Title className="fs-5 fw-bold d-flex align-items-center gap-2">
                        <KeyRound size={20} className="text-primary" />
                        <span>Cambia Password</span>
                    </Modal.Title>
                </Modal.Header>

                <Modal.Body>
                    {errore && (
                        <Alert variant="danger" className="py-2 small">
                            {errore}
                        </Alert>
                    )}

                    {successo ? (
                        <Alert variant="success" className="d-flex align-items-center gap-2 mb-0">
                            <CheckCircle2 size={20} />
                            <span>Password aggiornata con successo!</span>
                        </Alert>
                    ) : (
                        <>
                            <Form.Group className="mb-3">
                                <Form.Label className="small fw-semibold">Nuova password</Form.Label>
                                <Form.Control
                                    type="password"
                                    placeholder="Minimo 6 caratteri"
                                    required
                                    value={nuovaPassword}
                                    onChange={(e) => setNuovaPassword(e.target.value)}
                                />
                            </Form.Group>

                            <Form.Group className="mb-2">
                                <Form.Label className="small fw-semibold">Conferma nuova password</Form.Label>
                                <Form.Control
                                    type="password"
                                    placeholder="Ripeti la nuova password"
                                    required
                                    value={confermaPassword}
                                    onChange={(e) => setConfermaPassword(e.target.value)}
                                />
                            </Form.Group>
                        </>
                    )}
                </Modal.Body>

                {!successo && (
                    <Modal.Footer>
                        <Button variant="secondary" onClick={onHide} disabled={salvataggio}>
                            Annulla
                        </Button>
                        <Button variant="primary" type="submit" disabled={salvataggio}>
                            {salvataggio ? 'Salvataggio...' : 'Aggiorna password'}
                        </Button>
                    </Modal.Footer>
                )}
            </Form>
        </Modal>
    );
}