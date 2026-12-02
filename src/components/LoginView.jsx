import { useState } from 'react';
import { Container, Card, Form, Button, Alert } from 'react-bootstrap';
import { Wallet, Lock } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

export default function LoginView() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [errore, setErrore] = useState(null);

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        setErrore(null);

        const { error } = await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
        });

        if (error) {
            setErrore('Email o password non validi.');
        }
        setLoading(false);
    };

    return (
        <div className="bg-light min-vh-100 d-flex align-items-center py-5">
            <Container style={{ maxWidth: '420px' }}>
                <Card className="border-0 shadow-sm">
                    <Card.Body className="p-4">
                        <div className="text-center mb-4">
                            <div className="bg-primary text-white rounded-circle d-inline-flex p-3 mb-2">
                                <Wallet size={32} />
                            </div>
                            <h4 className="fw-bold mb-1">Cassa AC Parrocchia</h4>
                            <p className="text-muted small mb-0">
                                Accedi con le credenziali del tuo gruppo o tesoreria
                            </p>
                        </div>

                        {errore && (
                            <Alert variant="danger" className="small py-2">
                                {errore}
                            </Alert>
                        )}

                        <Form onSubmit={handleLogin}>
                            <Form.Group className="mb-3">
                                <Form.Label className="small fw-semibold">Email</Form.Label>
                                <Form.Control
                                    type="email"
                                    placeholder="es. pargoli@parrocchia.it"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                />
                            </Form.Group>

                            <Form.Group className="mb-4">
                                <Form.Label className="small fw-semibold">Password</Form.Label>
                                <Form.Control
                                    type="password"
                                    placeholder="••••••••"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                />
                            </Form.Group>

                            <div className="d-grid">
                                <Button variant="primary" type="submit" disabled={loading}>
                                    <Lock size={16} className="me-2" />
                                    {loading ? 'Accesso in corso...' : 'Entra'}
                                </Button>
                            </div>
                        </Form>
                    </Card.Body>
                </Card>
            </Container>
        </div>
    );
}