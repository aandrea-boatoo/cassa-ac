import { useState } from 'react';
import { Modal, Button, Form, Row, Col, Alert } from 'react-bootstrap';
import { ArrowRightLeft } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

export default function GirocontoModal({ show, onHide, gruppi, setMovimenti, profilo }) {
    const [daGruppo, setDaGruppo] = useState('generale');
    const [aGruppo, setAGruppo] = useState('ele');
    const [importo, setImporto] = useState('');
    const [causale, setCausale] = useState('Assegnazione budget annuale');
    const [data, setData] = useState(new Date().toISOString().split('T')[0]);
    const [salvataggio, setSalvataggio] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const valore = parseFloat(importo);
        if (!valore || valore <= 0 || daGruppo === aGruppo) return;

        setSalvataggio(true);
        const nomeOrigine = gruppi.find((g) => g.id === daGruppo)?.nome || daGruppo;
        const nomeDestinazione = gruppi.find((g) => g.id === aGruppo)?.nome || aGruppo;
        const autore = profilo?.nome || profilo?.email;

        const { data: inseriti, error } = await supabase
            .from('movimenti')
            .insert([
                {
                    data,
                    descrizione: `Giroconto verso ${nomeDestinazione}: ${causale.trim()}`,
                    importo: valore,
                    tipo: 'uscita',
                    categoria: 'Giroconto Interno',
                    gruppo_id: daGruppo,
                    stato: 'effettivo',
                    autore_nome: autore,
                },
                {
                    data,
                    descrizione: `Giroconto da ${nomeOrigine}: ${causale.trim()}`,
                    importo: valore,
                    tipo: 'entrata',
                    categoria: 'Giroconto Interno',
                    gruppo_id: aGruppo,
                    stato: 'effettivo',
                    autore_nome: autore,
                },
            ])
            .select();

        setSalvataggio(false);

        if (error) {
            alert('Errore durante il giroconto: ' + error.message);
            return;
        }

        const nuoviMovimenti = inseriti.map((m) => ({
            id: m.id,
            data: m.data,
            descrizione: m.descrizione,
            importo: Number(m.importo),
            tipo: m.tipo,
            categoria: m.categoria,
            gruppoId: m.gruppo_id,
            stato: m.stato,
            autoreNome: m.autore_nome,
        }));

        setMovimenti((prev) => [...nuoviMovimenti, ...prev]);
        setImporto('');
        onHide();
    };

    return (
        <Modal show={show} onHide={onHide} centered>
            <Form onSubmit={handleSubmit}>
                <Modal.Header closeButton>
                    <Modal.Title className="fs-5 fw-bold d-flex align-items-center gap-2">
                        <ArrowRightLeft size={20} className="text-primary" />
                        <span>Sposta Fondi / Giroconto</span>
                    </Modal.Title>
                </Modal.Header>

                <Modal.Body>
                    <Alert variant="info" className="small py-2">
                        Questa operazione registra automaticamente un'<strong>uscita</strong> dalla
                        cassa di partenza e un'<strong>entrata</strong> in quella di destinazione. La
                        liquidità totale dell'AC resta invariata.
                    </Alert>

                    <Row className="g-2 mb-3">
                        <Col md={6}>
                            <Form.Label className="small fw-semibold">Preleva da (Origine)</Form.Label>
                            <Form.Select value={daGruppo} onChange={(e) => setDaGruppo(e.target.value)}>
                                {gruppi.map((g) => (
                                    <option key={g.id} value={g.id}>
                                        {g.nome}
                                    </option>
                                ))}
                            </Form.Select>
                        </Col>

                        <Col md={6}>
                            <Form.Label className="small fw-semibold">Versa a (Destinazione)</Form.Label>
                            <Form.Select value={aGruppo} onChange={(e) => setAGruppo(e.target.value)}>
                                {gruppi.map((g) => (
                                    <option key={g.id} value={g.id}>
                                        {g.nome}
                                    </option>
                                ))}
                            </Form.Select>
                        </Col>
                    </Row>

                    {daGruppo === aGruppo && (
                        <div className="text-danger small mb-3">
                            La cassa di origine e quella di destinazione devono essere diverse.
                        </div>
                    )}

                    <Row className="g-2 mb-3">
                        <Col xs={6}>
                            <Form.Label className="small fw-semibold">Importo (€)</Form.Label>
                            <Form.Control
                                type="number"
                                step="0.01"
                                min="0.01"
                                placeholder="0.00"
                                required
                                value={importo}
                                onChange={(e) => setImporto(e.target.value)}
                            />
                        </Col>
                        <Col xs={6}>
                            <Form.Label className="small fw-semibold">Data</Form.Label>
                            <Form.Control
                                type="date"
                                required
                                value={data}
                                onChange={(e) => setData(e.target.value)}
                            />
                        </Col>
                    </Row>

                    <Form.Group>
                        <Form.Label className="small fw-semibold">Causale</Form.Label>
                        <Form.Control
                            type="text"
                            placeholder="Es. Assegnazione budget annuale ACR"
                            required
                            value={causale}
                            onChange={(e) => setCausale(e.target.value)}
                        />
                    </Form.Group>
                </Modal.Body>

                <Modal.Footer>
                    <Button variant="secondary" onClick={onHide} disabled={salvataggio}>
                        Annulla
                    </Button>
                    <Button variant="primary" type="submit" disabled={daGruppo === aGruppo || salvataggio}>
                        {salvataggio ? 'Trasferimento...' : 'Conferma Trasferimento'}
                    </Button>
                </Modal.Footer>
            </Form>
        </Modal>
    );
}