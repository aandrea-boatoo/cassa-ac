import { useState, useEffect } from 'react';
import { Container, Card, Form, Button, Alert, InputGroup } from 'react-bootstrap';
import { UserCheck, KeyRound, Edit3 } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

const DOMINIO_DEFAULT = '@uparcella.com';

// Estrae sempre e solo lo username (toglie @uparcella.com o qualsiasi dominio)
const soloUsername = (valore) => {
    if (!valore) return '';
    return valore.includes('@') ? valore.split('@')[0] : valore;
};

export default function LoginView() {
    const [profiliDisponibili, setProfiliDisponibili] = useState([]);
    const [modalitaManuale, setModalitaManuale] = useState(false);
    const [identificativo, setIdentificativo] = useState('');
    const [password, setPassword] = useState('');
    const [errore, setErrore] = useState('');
    const [caricamento, setCaricamento] = useState(false);

    useEffect(() => {
        const fetchProfiliLogin = async () => {
            const { data, error } = await supabase.rpc('get_login_profiles');
            if (!error && Array.isArray(data) && data.length > 0) {
                setProfiliDisponibili(data);
                setIdentificativo(data[0].email);
            } else {
                setModalitaManuale(true);
            }
        };

        fetchProfiliLogin();
    }, []);

    const handleLogin = async (e) => {
        e.preventDefault();
        setErrore('');

        let emailFinale = identificativo.trim().toLowerCase();
        if (!emailFinale || !password) return;

        // Dietro le quinte aggiunge @uparcella.com se l'utente ha inserito solo lo username
        if (!emailFinale.includes('@')) {
            emailFinale = `${emailFinale}${DOMINIO_DEFAULT}`;
        }

        setCaricamento(true);
        const { error } = await supabase.auth.signInWithPassword({
            email: emailFinale,
            password,
        });
        setCaricamento(false);

        if (error) {
            setErrore('Credenziali non valide. Controlla utente e password.');
        }
    };

    return (
        <Container className="d-flex align-items-center justify-content-center min-vh-100 py-4">
            <Card className="border-0 shadow-sm w-100" style={{ maxWidth: '410px' }}>
                <Card.Body className="p-4">
                    <div className="text-center mb-4">
                        <img
                            src="/icon-512.png"
                            alt="Logo Cassa AC"
                            className="rounded-3 mb-2 shadow-sm"
                            style={{ width: '68px', height: '68px', objectFit: 'cover' }}
                            onError={(e) => {
                                e.currentTarget.style.display = 'none';
                            }}
                        />
                        <h4 className="fw-bold mb-1">Cassa AC</h4>
                        <p className="text-muted small mb-0">
                            Accedi alla tesoreria del tuo gruppo
                        </p>
                    </div>

                    {errore && (
                        <Alert variant="danger" className="py-2 small">
                            {errore}
                        </Alert>
                    )}

                    <Form onSubmit={handleLogin}>
                        <Form.Group className="mb-3">
                            <div className="d-flex justify-content-between align-items-center mb-1">
                                <Form.Label className="small fw-semibold mb-0">
                                    Utente / Gruppo
                                </Form.Label>

                                {profiliDisponibili.length > 0 && (
                                    <Button
                                        type="button"
                                        variant="link"
                                        size="sm"
                                        className="p-0 text-decoration-none small d-inline-flex align-items-center gap-1"
                                        onClick={() => {
                                            const prossimoManuale = !modalitaManuale;
                                            setModalitaManuale(prossimoManuale);
                                            if (prossimoManuale) {
                                                setIdentificativo('');
                                            } else if (profiliDisponibili[0]) {
                                                setIdentificativo(profiliDisponibili[0].email);
                                            }
                                        }}
                                    >
                                        <Edit3 size={13} />
                                        <span>
                                            {modalitaManuale ? 'Scegli da lista' : 'Scrivi a mano'}
                                        </span>
                                    </Button>
                                )}
                            </div>

                            {!modalitaManuale && profiliDisponibili.length > 0 ? (
                                <Form.Select
                                    value={identificativo}
                                    onChange={(e) => {
                                        if (e.target.value === '__manuale__') {
                                            setModalitaManuale(true);
                                            setIdentificativo('');
                                        } else {
                                            setIdentificativo(e.target.value);
                                        }
                                    }}
                                >
                                    {profiliDisponibili.map((p) => {
                                        const userPulito = soloUsername(p.email);
                                        const nomePulito = soloUsername(p.nome);

                                        return (
                                            <option key={p.email} value={p.email}>
                                                {nomePulito && nomePulito.toLowerCase() !== userPulito.toLowerCase()
                                                    ? `${nomePulito} (${userPulito})`
                                                    : userPulito}
                                            </option>
                                        );
                                    })}
                                    <option value="__manuale__">
                                        ✏️ Altro / Scrivi nome utente...
                                    </option>
                                </Form.Select>
                            ) : (
                                <InputGroup>
                                    <InputGroup.Text className="bg-light">
                                        <UserCheck size={16} className="text-muted" />
                                    </InputGroup.Text>
                                    <Form.Control
                                        type="text"
                                        autoCapitalize="none"
                                        autoCorrect="off"
                                        placeholder="Nome utente (es. elementari)"
                                        required
                                        value={identificativo}
                                        onChange={(e) => setIdentificativo(e.target.value)}
                                    />
                                </InputGroup>
                            )}
                        </Form.Group>

                        <Form.Group className="mb-4">
                            <Form.Label className="small fw-semibold">Password</Form.Label>
                            <InputGroup>
                                <InputGroup.Text className="bg-light">
                                    <KeyRound size={16} className="text-muted" />
                                </InputGroup.Text>
                                <Form.Control
                                    type="password"
                                    placeholder="Inserisci password"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                />
                            </InputGroup>
                        </Form.Group>

                        <div className="d-grid">
                            <Button variant="primary" type="submit" disabled={caricamento}>
                                {caricamento ? 'Accesso in corso...' : 'Entra'}
                            </Button>
                        </div>
                    </Form>
                </Card.Body>
            </Card>
        </Container>
    );
}