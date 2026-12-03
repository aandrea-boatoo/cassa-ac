import { Navbar, Container, Badge, Button } from 'react-bootstrap';
import { Wallet, ShieldCheck, User, LogOut } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

export default function NavbarTop({ profilo }) {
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
                    <span className="text-white small d-none d-sm-inline">
                        {formattaUtente(profilo?.email)}
                    </span>

                    {profilo?.ruolo === 'admin' ? (
                        <Badge bg="warning" text="dark" className="d-flex align-items-center gap-1 py-2">
                            <ShieldCheck size={14} /> Tesoriere Admin
                        </Badge>
                    ) : (
                        <Badge bg="light" text="dark" className="d-flex align-items-center gap-1 py-2">
                            <User size={14} /> Educatore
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
        </Navbar>
    );
}