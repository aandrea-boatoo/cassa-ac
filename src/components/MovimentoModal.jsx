import { useState, useEffect, useRef } from 'react';
import { Modal, Button, Form, Row, Col, ButtonGroup, ToggleButton } from 'react-bootstrap';
import { Camera, Image as ImageIcon, X } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { compressImage } from '../lib/compressImage';

export default function MovimentoModal({
    show,
    onHide,
    setMovimenti,
    gruppi,
    ruoloAttivo,
    profilo,
    listaProfili = [],
}) {
    const [tipo, setTipo] = useState('uscita');
    const [stato, setStato] = useState('effettivo');
    const [gruppoId, setGruppoId] = useState('ele');
    const [descrizione, setDescrizione] = useState('');
    const [importo, setImporto] = useState('');
    const [categoria, setCategoria] = useState('Materiale attività');
    const [data, setData] = useState(new Date().toISOString().split('T')[0]);

    const [daRimborsare, setDaRimborsare] = useState(false);
    const [rimborsoA, setRimborsoA] = useState('');

    const [fileScontrino, setFileScontrino] = useState(null);
    const [anteprimaUrl, setAnteprimaUrl] = useState(null);
    const [salvataggio, setSalvataggio] = useState(false);

    const cameraInputRef = useRef(null);
    const galleryInputRef = useRef(null);

    // Elenco nomi univoci e ordinati dei profili registrati
    const nomiProfili = listaProfili
        .map((p) => (p.nome || p.email || '').trim())
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b));

    useEffect(() => {
        if (ruoloAttivo !== 'admin') {
            setGruppoId(ruoloAttivo);
        } else {
            setGruppoId('generale');
        }

        const nomeDefault = (profilo?.nome || profilo?.email || '').trim();
        if (nomeDefault && nomiProfili.includes(nomeDefault)) {
            setRimborsoA(nomeDefault);
        } else if (nomiProfili.length > 0) {
            setRimborsoA(nomiProfili[0]);
        } else {
            setRimborsoA('');
        }
    }, [ruoloAttivo, profilo, listaProfili, show]);

    const handleSelezionaFile = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (anteprimaUrl) URL.revokeObjectURL(anteprimaUrl);
        setFileScontrino(file);
        setAnteprimaUrl(URL.createObjectURL(file));
        e.target.value = '';
    };

    const handleRimuoviFile = () => {
        setFileScontrino(null);
        if (anteprimaUrl) URL.revokeObjectURL(anteprimaUrl);
        setAnteprimaUrl(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!descrizione.trim() || !importo || Number(importo) <= 0) return;

        const isSpesaEffettiva = tipo === 'uscita' && stato === 'effettivo';
        const mostraRimborso = isSpesaEffettiva && daRimborsare;
        const beneficiario = mostraRimborso ? rimborsoA.trim() : null;

        if (mostraRimborso && !beneficiario) return;

        setSalvataggio(true);
        let publicScontrinoUrl = null;

        try {
            // 1. Se presente, comprimi e carica lo scontrino su Supabase Storage
            if (isSpesaEffettiva && fileScontrino) {
                const fileCompresso = await compressImage(fileScontrino);
                const nomeFile = `${gruppoId}/${Date.now()}_${Math.random()
                    .toString(36)
                    .slice(2, 7)}.jpg`;

                const { error: uploadError } = await supabase.storage
                    .from('scontrini')
                    .upload(nomeFile, fileCompresso, {
                        contentType: 'image/jpeg',
                        upsert: false,
                    });

                if (uploadError) throw uploadError;

                const { data: urlData } = supabase.storage
                    .from('scontrini')
                    .getPublicUrl(nomeFile);

                publicScontrinoUrl = urlData.publicUrl;
            }

            // 2. Salva il record nella tabella movimenti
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
                        rimborso_a: beneficiario,
                        rimborsato: false,
                        scontrino_url: publicScontrinoUrl,
                    },
                ])
                .select()
                .single();

            if (error) throw error;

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
                    rimborsoA: inserito.rimborso_a,
                    rimborsato: inserito.rimborsato,
                    scontrinoUrl: inserito.scontrino_url,
                    verificato: false,
                },
                ...prev,
            ]);

            setDescrizione('');
            setImporto('');
            setStato('effettivo');
            setDaRimborsare(false);
            handleRimuoviFile();
            onHide();
        } catch (err) {
            alert('Errore durante il salvataggio: ' + err.message);
        } finally {
            setSalvataggio(false);
        }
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
                                inputMode="decimal"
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

                    <Form.Group className="mb-3">
                        <Form.Label className="small fw-semibold">Descrizione / Causale</Form.Label>
                        <Form.Control
                            type="text"
                            placeholder="Es. Acquisto cartelloni, Ordine Amazon..."
                            required
                            value={descrizione}
                            onChange={(e) => setDescrizione(e.target.value)}
                        />
                    </Form.Group>

                    {tipo === 'uscita' && stato === 'effettivo' && (
                        <>
                            {/* Allegato foto scontrino (Fotocamera diretta o Galleria) */}
                            <Form.Group className="mb-3">
                                <Form.Label className="small fw-semibold">
                                    Scontrino o screenshot acquisto (opzionale)
                                </Form.Label>

                                {/* Input nascosti per separare Fotocamera e Galleria */}
                                <input
                                    ref={cameraInputRef}
                                    type="file"
                                    accept="image/*"
                                    capture="environment"
                                    className="d-none"
                                    onChange={handleSelezionaFile}
                                />
                                <input
                                    ref={galleryInputRef}
                                    type="file"
                                    accept="image/*"
                                    className="d-none"
                                    onChange={handleSelezionaFile}
                                />

                                {!anteprimaUrl ? (
                                    <div className="d-flex gap-2">
                                        <Button
                                            type="button"
                                            variant="outline-primary"
                                            size="sm"
                                            className="flex-fill d-flex align-items-center justify-content-center gap-2 py-2"
                                            onClick={() => cameraInputRef.current?.click()}
                                        >
                                            <Camera size={16} />
                                            <span>Scatta foto</span>
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="outline-secondary"
                                            size="sm"
                                            className="flex-fill d-flex align-items-center justify-content-center gap-2 py-2"
                                            onClick={() => galleryInputRef.current?.click()}
                                        >
                                            <ImageIcon size={16} />
                                            <span>Galleria / Screen</span>
                                        </Button>
                                    </div>
                                ) : (
                                    <div className="position-relative d-inline-block border rounded p-1 bg-light">
                                        <img
                                            src={anteprimaUrl}
                                            alt="Anteprima scontrino"
                                            style={{ maxHeight: '140px', maxWidth: '100%', objectFit: 'contain' }}
                                        />
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="danger"
                                            className="position-absolute top-0 end-0 m-1 p-1 lh-1"
                                            onClick={handleRimuoviFile}
                                            title="Rimuovi allegato"
                                        >
                                            <X size={14} />
                                        </Button>
                                    </div>
                                )}
                            </Form.Group>

                            {/* Sezione rimborso con menu a tendina rigido dei profili */}
                            <div className="p-3 bg-light rounded border">
                                <Form.Check
                                    type="switch"
                                    id="switch-rimborso"
                                    label="Anticipato da una persona (da rimborsare)"
                                    className="fw-semibold small"
                                    checked={daRimborsare}
                                    onChange={(e) => setDaRimborsare(e.target.checked)}
                                />

                                {daRimborsare && (
                                    <Form.Group className="mt-2">
                                        <Form.Label className="small text-muted mb-1">
                                            Seleziona il profilo da rimborsare
                                        </Form.Label>
                                        <Form.Select
                                            required={daRimborsare}
                                            value={rimborsoA}
                                            onChange={(e) => setRimborsoA(e.target.value)}
                                        >
                                            {nomiProfili.length === 0 ? (
                                                <option value="">Nessun profilo disponibile</option>
                                            ) : (
                                                nomiProfili.map((nome) => (
                                                    <option key={nome} value={nome}>
                                                        {nome}
                                                    </option>
                                                ))
                                            )}
                                        </Form.Select>
                                    </Form.Group>
                                )}
                            </div>
                        </>
                    )}
                </Modal.Body>

                <Modal.Footer>
                    <Button variant="secondary" onClick={onHide} disabled={salvataggio}>
                        Annulla
                    </Button>
                    <Button variant="primary" type="submit" disabled={salvataggio}>
                        {salvataggio ? 'Caricamento...' : 'Salva'}
                    </Button>
                </Modal.Footer>
            </Form>
        </Modal>
    );
}