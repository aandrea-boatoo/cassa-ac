import { Navbar, Container, Badge, Button } from 'react-bootstrap';
import { Wallet, ShieldCheck, User, LogOut, KeyRound } from 'lucide-react';
import { useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import CambiaPasswordModal from './CambiaPasswordModal';

export default function NavbarTop({ profilo }) {
    const [showPasswordModal, setShowPasswordModal] = useState(false);
    const handleLogout = async () => {
        await supabase.auth.signOut();
    };
    const formattaUtente = (valore) => {
        if (!valore) return '';
        return valore.includes('@') ? valore.split('@')[0] : valore;
    };

    return (
        <Navbar bg="primary" variant="dark" expand="lg" className="shadow-sm mb-4">
            <Container>
                <Navbar.Brand className="d-flex align-items-center gap-2 fw-bold">
                    <Wallet size={24} />
                    <span>Cassa AC UPArcella</span>
                </Navbar.Brand>

                <div className="d-flex align-items-center gap-3 ms-auto">
                    <Button
                        size="sm"
                        variant="outline-secondary"
                        onClick={() => setShowPasswordModal(true)}
                        title="Cambia password"
                        aria-label="Cambia password"
                        className="d-inline-flex align-items-center bg-primary-subtle gap-1"
                    >
                        <KeyRound size={15} />
                        <span className="d-none d-sm-inline">Password</span>
                    </Button>
                    {profilo?.ruolo === 'admin' ? (
                        <Badge bg="warning" text="dark" className="d-flex align-items-center gap-1 py-2">
                            <ShieldCheck size={14} /> {formattaUtente(profilo?.email)}
                        </Badge>
                    ) : (
                        <Badge bg="white" text="dark" className="d-flex align-items-center gap-1 py-2">
                            <User size={14} /> {formattaUtente(profilo?.email)}
                        </Badge>
                    )}

                    <Button
                        variant="outline-light"
                        size="sm"
                        onClick={handleLogout}
                        className="d-flex align-items-center gap-1"
                        title="Esci dall'account"
                    >
                        <LogOut size={15} />
                        <span className="d-none d-md-inline">Esci</span>
                    </Button>
                </div>
            </Container>
            <CambiaPasswordModal
                show={showPasswordModal}
                onHide={() => setShowPasswordModal(false)}
            />
        </Navbar>

    );
}