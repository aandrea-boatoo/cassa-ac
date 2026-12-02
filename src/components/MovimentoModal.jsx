import { useState, useEffect } from 'react';
import { Modal, Button, Form, Row, Col, ButtonGroup, ToggleButton } from 'react-bootstrap';
import { supabase } from '../lib/supabaseClient';

export default function MovimentoModal({
    show,
    onHide,
    setMovimenti,
    gruppi,
    ruoloAttivo,
    profilo,
}) {
    const [tipo, setTipo] = useState('uscita');
    const [stato, setStato] = useState('effettivo');
    const [gruppoId, setGruppoId] = useState('ele');
    const [descrizione, setDescrizione] = useState('');
    const [importo, setImporto] = useState('');
    const [categoria, setCategoria] = useState('Materiale attività');
    const [data, setData] = useState(new Date().toISOString().split('T')[0]);
    const [salvataggio, setSalvataggio] = useState(false);

    useEffect(() => {
        if (ruoloAttivo !== 'admin') {
            setGruppoId(ruoloAttivo);
        } else {
            setGruppoId('generale');
        }
    }, [ruoloAttivo, show]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!descrizione.trim() || !importo || Number(importo) <= 0) return;

        setSalvataggio(true);
        const { data: inserito, error } = await supabase
            .from('movimenti')
            .insert([
                {
                    data,
                    descrizione: descrizione.trim(),
                    importo: parseFloat(importo),
                    tipo,
                    categoria,
                    gruppo_id: gruppoId,
                    stato,
                    autore_nome: profilo?.nome || profilo?.email,
                },
            ])
            .select()
            .single();

        setSalvataggio(false);

        if (error) {
            alert('Errore durante il salvataggio: ' + error.message);
            return;
        }

        setMovimenti((prev) => [
            {
                id: inserito.id,
                data: inserito.data,
                descrizione: inserito.descrizione,
                importo: Number(inserito.importo),
                tipo: inserito.tipo,
                categoria: inserito.categoria,
                gruppoId: inserito.gruppo_id,
                stato: inserito.stato,
                autoreNome: inserito.autore_nome,
            },
            ...prev,
        ]);

        setDescrizione('');
        setImporto('');
        setStato('effettivo');
        onHide();
    };

    return (
        <Modal show={show} onHide={onHide} centered>
            <Form onSubmit={handleSubmit}>
                <Modal.Header closeButton>
                    <Modal.Title className="fs-5 fw-bold">Registra Movimento o Preventivo</Modal.Title>
                </Modal.Header>

                <Modal.Body>
                    <div className="d-grid mb-3">
                        <ButtonGroup>
                            <ToggleButton
                                id="radio-uscita"
                                type="radio"
                                variant={tipo === 'uscita' ? 'danger' : 'outline-danger'}
                                name="tipo"
                                value="uscita"
                                checked={tipo === 'uscita'}
                                onChange={(e) => setTipo(e.currentTarget.value)}
                            >
                                - Spesa / Uscita
                            </ToggleButton>
                            <ToggleButton
                                id="radio-entrata"
                                type="radio"
                                variant={tipo === 'entrata' ? 'success' : 'outline-success'}
                                name="tipo"
                                value="entrata"
                                checked={tipo === 'entrata'}
                                onChange={(e) => setTipo(e.currentTarget.value)}
                            >
                                + Entrata / Raccolta
                            </ToggleButton>
                        </ButtonGroup>
                    </div>

                    <Form.Group className="mb-3">
                        <Form.Label className="small fw-semibold text-muted">Stato dell'operazione</Form.Label>
                        <div className="d-flex gap-3">
                            <Form.Check
                                type="radio"
                                label="Movimento effettivo (già avvenuto)"
                                name="stato"
                                id="stato-effettivo"
                                checked={stato === 'effettivo'}
                                onChange={() => setStato('effettivo')}
                            />
                            <Form.Check
                                type="radio"
                                label="Preventivo / Previsione"
                                name="stato"
                                id="stato-preventivo"
                                checked={stato === 'preventivo'}
                                onChange={() => setStato('preventivo')}
                            />
                        </div>
                    </Form.Group>

                    {ruoloAttivo === 'admin' && (
                        <Form.Group className="mb-3">
                            <Form.Label className="small fw-semibold">Cassa / Gruppo</Form.Label>
                            <Form.Select value={gruppoId} onChange={(e) => setGruppoId(e.target.value)}>
                                {gruppi.map((g) => (
                                    <option key={g.id} value={g.id}>
                                        {g.nome}
                                    </option>
                                ))}
                            </Form.Select>
                        </Form.Group>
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

                    <Form.Group className="mb-3">
                        <Form.Label className="small fw-semibold">Categoria</Form.Label>
                        <Form.Select value={categoria} onChange={(e) => setCategoria(e.target.value)}>
                            <option value="Materiale attività">Materiale attività</option>
                            <option value="Autofinanziamento">Autofinanziamento / Raccolta fondi</option>
                            <option value="Uscite / Campi">Uscite / Campi</option>
                            <option value="Formazione / Sussidi">Formazione / Sussidi</option>
                            <option value="Amministrazione">Amministrazione / Tessere</option>
                            <option value="Altro">Altro</option>
                        </Form.Select>
                    </Form.Group>

                    <Form.Group className="mb-2">
                        <Form.Label className="small fw-semibold">Descrizione / Causale</Form.Label>
                        <Form.Control
                            type="text"
                            placeholder="Es. Acquisto cartelloni, Vendita torte..."
                            required
                            value={descrizione}
                            onChange={(e) => setDescrizione(e.target.value)}
                        />
                    </Form.Group>
                </Modal.Body>

                <Modal.Footer>
                    <Button variant="secondary" onClick={onHide} disabled={salvataggio}>
                        Annulla
                    </Button>
                    <Button variant="primary" type="submit" disabled={salvataggio}>
                        {salvataggio ? 'Salvataggio...' : 'Salva'}
                    </Button>
                </Modal.Footer>
            </Form>
        </Modal>
    );
}