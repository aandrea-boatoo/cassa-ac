import { useState, useEffect } from 'react';
import { Modal, Button, Form, Row, Col, ButtonGroup } from 'react-bootstrap';
import {
    ArrowDownCircle,
    ArrowUpCircle,
    Upload,
    Receipt,
    Trash2,
} from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

const CATEGORIE_USCITA = [
    'Materiale',
    'Autofinanziamento',
    'Campi/Prenotazioni',
    'Spese Animatori',
    'Altro',
];

const CATEGORIE_ENTRATA = [
    'Autofinanziamenti',
    'Iscrizioni/Campi',
    'Altro',
];

export default function MovimentoModal({
    show,
    onHide,
    gruppi = [],
    ruoloAttivo,
    autoreNome,
    listaProfili = [],
    setMovimenti,
    movimentoDaModificare = null,
}) {
    const isAdmin = ruoloAttivo === 'admin';
    const isModifica = Boolean(movimentoDaModificare);

    const [tipo, setTipo] = useState('uscita');
    const [stato, setStato] = useState('effettivo');
    const [gruppoId, setGruppoId] = useState('');
    const [data, setData] = useState(() => new Date().toISOString().split('T')[0]);
    const [descrizione, setDescrizione] = useState('');
    const [importo, setImporto] = useState('');
    const [categoria, setCategoria] = useState(CATEGORIE_USCITA[0]);

    // Gestione anticipi / rimborsi (solo per uscite effettive)
    const [daRimborsare, setDaRimborsare] = useState(false);
    const [rimborsoA, setRimborsoA] = useState('');
    const [rimborsato, setRimborsato] = useState(false);

    // Allegato scontrino
    const [fileScontrino, setFileScontrino] = useState(null);
    const [scontrinoEsistenteUrl, setScontrinoEsistenteUrl] = useState(null);
    const [rimuoviScontrinoEsistente, setRimuoviScontrinoEsistente] = useState(false);
    const [salvataggio, setSalvataggio] = useState(false);

    const categorieDisponibili =
        tipo === 'entrata' ? CATEGORIE_ENTRATA : CATEGORIE_USCITA;

    // Popola i campi se in modalità modifica, altrimenti resetta per nuovo inserimento
    useEffect(() => {
        if (!show) return;

        if (movimentoDaModificare) {
            const tipoIniziale = movimentoDaModificare.tipo || 'uscita';
            const listaCat =
                tipoIniziale === 'entrata' ? CATEGORIE_ENTRATA : CATEGORIE_USCITA;

            setTipo(tipoIniziale);
            setStato(movimentoDaModificare.stato || 'effettivo');
            setGruppoId(movimentoDaModificare.gruppoId || gruppi[0]?.id || '');
            setData(
                movimentoDaModificare.data || new Date().toISOString().split('T')[0]
            );
            setDescrizione(movimentoDaModificare.descrizione || '');
            setImporto(
                movimentoDaModificare.importo !== undefined
                    ? String(movimentoDaModificare.importo)
                    : ''
            );
            setCategoria(
                listaCat.includes(movimentoDaModificare.categoria)
                    ? movimentoDaModificare.categoria
                    : listaCat[0]
            );

            const haRimborso = Boolean(movimentoDaModificare.rimborsoA);
            setDaRimborsare(haRimborso);
            setRimborsoA(
                movimentoDaModificare.rimborsoA ||
                autoreNome ||
                listaProfili[0]?.nome ||
                ''
            );
            setRimborsato(Boolean(movimentoDaModificare.rimborsato));

            setFileScontrino(null);
            setScontrinoEsistenteUrl(movimentoDaModificare.scontrinoUrl || null);
            setRimuoviScontrinoEsistente(false);
        } else {
            setTipo('uscita');
            setStato('effettivo');
            setGruppoId(isAdmin ? gruppi[0]?.id || '' : ruoloAttivo || '');
            setData(new Date().toISOString().split('T')[0]);
            setDescrizione('');
            setImporto('');
            setCategoria(CATEGORIE_USCITA[0]);
            setDaRimborsare(false);
            setRimborsoA(autoreNome || listaProfili[0]?.nome || '');
            setRimborsato(false);
            setFileScontrino(null);
            setScontrinoEsistenteUrl(null);
            setRimuoviScontrinoEsistente(false);
        }
    }, [
        show,
        movimentoDaModificare,
        isAdmin,
        gruppi,
        ruoloAttivo,
        autoreNome,
        listaProfili,
    ]);

    const handleCambiaTipo = (nuovoTipo) => {
        setTipo(nuovoTipo);
        const nuovaLista =
            nuovoTipo === 'entrata' ? CATEGORIE_ENTRATA : CATEGORIE_USCITA;
        if (!nuovaLista.includes(categoria)) {
            setCategoria(nuovaLista[0]);
        }
        if (nuovoTipo === 'entrata') {
            setDaRimborsare(false);
            setRimborsato(false);
        }
    };

    const rimuoviFileDaStorage = async (url) => {
        if (!url) return;
        const parti = url.split('/scontrini/');
        if (parti[1]) {
            await supabase.storage.from('scontrini').remove([parti[1]]);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const importoNum = parseFloat(importo);
        if (!descrizione.trim() || isNaN(importoNum) || importoNum <= 0 || !gruppoId) {
            return;
        }

        setSalvataggio(true);

        // 1. Gestione scontrino su Supabase Storage
        let scontrinoUrlFinale = rimuoviScontrinoEsistente
            ? null
            : scontrinoEsistenteUrl;

        if (fileScontrino) {
            // Se c'era un vecchio file, lo rimuove prima di caricare il nuovo
            if (scontrinoEsistenteUrl) {
                await rimuoviFileDaStorage(scontrinoEsistenteUrl);
            }

            const estensione = fileScontrino.name.split('.').pop();
            const nomeFile = `${gruppoId}/${Date.now()}_${Math.random()
                .toString(36)
                .substring(2, 8)}.${estensione}`;

            const { error: uploadError } = await supabase.storage
                .from('scontrini')
                .upload(nomeFile, fileScontrino);

            if (uploadError) {
                setSalvataggio(false);
                alert('Errore nel caricamento dello scontrino: ' + uploadError.message);
                return;
            }

            const { data: publicUrlData } = supabase.storage
                .from('scontrini')
                .getPublicUrl(nomeFile);

            scontrinoUrlFinale = publicUrlData?.publicUrl || null;
        } else if (rimuoviScontrinoEsistente && scontrinoEsistenteUrl) {
            await rimuoviFileDaStorage(scontrinoEsistenteUrl);
        }

        // 2. Preparazione payload movimento
        const isUscitaEffettiva = tipo === 'uscita' && stato === 'effettivo';
        const destinatarioRimborso =
            isUscitaEffettiva && daRimborsare && rimborsoA.trim()
                ? rimborsoA.trim()
                : null;

        if (isModifica) {
            const recordAggiornato = {
                data,
                descrizione: descrizione.trim(),
                importo: importoNum,
                tipo,
                categoria,
                gruppo_id: gruppoId,
                stato,
                rimborso_a: destinatarioRimborso,
                rimborsato: destinatarioRimborso ? rimborsato : false,
                scontrino_url: scontrinoUrlFinale,
            };

            const { data: aggiornato, error } = await supabase
                .from('movimenti')
                .update(recordAggiornato)
                .eq('id', movimentoDaModificare.id)
                .select()
                .single();

            setSalvataggio(false);

            if (error) {
                alert('Errore durante la modifica del movimento: ' + error.message);
                return;
            }

            if (aggiornato) {
                setMovimenti((prev) =>
                    prev.map((m) =>
                        m.id === aggiornato.id
                            ? {
                                ...m,
                                data: aggiornato.data,
                                descrizione: aggiornato.descrizione,
                                importo: Number(aggiornato.importo),
                                tipo: aggiornato.tipo,
                                categoria: aggiornato.categoria,
                                gruppoId: aggiornato.gruppo_id,
                                stato: aggiornato.stato,
                                rimborsoA: aggiornato.rimborso_a,
                                rimborsato: Boolean(aggiornato.rimborsato),
                                scontrinoUrl: aggiornato.scontrino_url,
                            }
                            : m
                    )
                );
            }

            onHide();
            return;
        }

        // 3. Creazione nuovo movimento
        const nuovoRecord = {
            data,
            descrizione: descrizione.trim(),
            importo: importoNum,
            tipo,
            categoria,
            gruppo_id: gruppoId,
            stato,
            autore_nome: autoreNome || null,
            rimborso_a: destinatarioRimborso,
            rimborsato: false,
            scontrino_url: scontrinoUrlFinale,
            verificato: false,
        };

        const { data: inserito, error } = await supabase
            .from('movimenti')
            .insert([nuovoRecord])
            .select()
            .single();

        setSalvataggio(false);

        if (error) {
            alert('Errore durante il salvataggio del movimento: ' + error.message);
            return;
        }

        if (inserito) {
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
                    rimborsato: Boolean(inserito.rimborsato),
                    scontrinoUrl: inserito.scontrino_url,
                    verificato: Boolean(inserito.verificato),
                },
                ...prev,
            ]);
        }

        onHide();
    };

    return (
        <Modal show={show} onHide={onHide} centered>
            <Form onSubmit={handleSubmit}>
                <Modal.Header closeButton>
                    <Modal.Title className="fs-5 fw-bold">
                        {isModifica ? 'Modifica Movimento' : 'Nuovo Movimento'}
                    </Modal.Title>
                </Modal.Header>

                <Modal.Body>
                    {/* Selettore Tipo: Spesa / Entrata */}
                    <div className="d-grid mb-3">
                        <ButtonGroup>
                            <Button
                                type="button"
                                variant={tipo === 'uscita' ? 'danger' : 'outline-danger'}
                                onClick={() => handleCambiaTipo('uscita')}
                                className="d-inline-flex align-items-center justify-content-center gap-2 fw-semibold"
                            >
                                <ArrowDownCircle size={18} />
                                <span>Spesa / Uscita</span>
                            </Button>
                            <Button
                                type="button"
                                variant={tipo === 'entrata' ? 'success' : 'outline-success'}
                                onClick={() => handleCambiaTipo('entrata')}
                                className="d-inline-flex align-items-center justify-content-center gap-2 fw-semibold"
                            >
                                <ArrowUpCircle size={18} />
                                <span>Entrata</span>
                            </Button>
                        </ButtonGroup>
                    </div>

                    {/* Selettore Gruppo (solo se Admin) */}
                    {isAdmin && (
                        <Form.Group className="mb-3">
                            <Form.Label className="small fw-semibold">Gruppo / Cassa</Form.Label>
                            <Form.Select
                                value={gruppoId}
                                onChange={(e) => setGruppoId(e.target.value)}
                                required
                            >
                                {gruppi.map((g) => (
                                    <option key={g.id} value={g.id}>
                                        {g.nome}
                                    </option>
                                ))}
                            </Form.Select>
                        </Form.Group>
                    )}

                    {/* Importo e Data */}
                    <Row className="g-2 mb-3">
                        <Col xs={6}>
                            <Form.Group>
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
                            </Form.Group>
                        </Col>

                        <Col xs={6}>
                            <Form.Group>
                                <Form.Label className="small fw-semibold">Data</Form.Label>
                                <Form.Control
                                    type="date"
                                    required
                                    value={data}
                                    onChange={(e) => setData(e.target.value)}
                                />
                            </Form.Group>
                        </Col>
                    </Row>

                    {/* Descrizione */}
                    <Form.Group className="mb-3">
                        <Form.Label className="small fw-semibold">Descrizione</Form.Label>
                        <Form.Control
                            type="text"
                            placeholder={
                                tipo === 'uscita'
                                    ? 'Es. Cartoncini e colla, Merenda sabato...'
                                    : 'Es. Vendita torte, Quote campo estivo...'
                            }
                            required
                            value={descrizione}
                            onChange={(e) => setDescrizione(e.target.value)}
                        />
                    </Form.Group>

                    {/* Categoria e Stato */}
                    <Row className="g-2 mb-3">
                        <Col xs={12} sm={6}>
                            <Form.Group>
                                <Form.Label className="small fw-semibold">Categoria</Form.Label>
                                <Form.Select
                                    value={categoria}
                                    onChange={(e) => setCategoria(e.target.value)}
                                >
                                    {categorieDisponibili.map((cat) => (
                                        <option key={cat} value={cat}>
                                            {cat}
                                        </option>
                                    ))}
                                </Form.Select>
                            </Form.Group>
                        </Col>

                        <Col xs={12} sm={6}>
                            <Form.Group>
                                <Form.Label className="small fw-semibold">Stato</Form.Label>
                                <Form.Select
                                    value={stato}
                                    onChange={(e) => {
                                        setStato(e.target.value);
                                        if (e.target.value === 'preventivo') {
                                            setDaRimborsare(false);
                                            setRimborsato(false);
                                        }
                                    }}
                                >
                                    <option value="effettivo">Effettivo (già avvenuto)</option>
                                    <option value="preventivo">Preventivo (da approvare)</option>
                                </Form.Select>
                            </Form.Group>
                        </Col>
                    </Row>

                    {/* Sezione Rimborso / Anticipo (solo per Spese Effettive) */}
                    {tipo === 'uscita' && stato === 'effettivo' && (
                        <div className="bg-light rounded border mb-3 p-3">
                            <Form.Check
                                type="switch"
                                id="switch-da-rimborsare"
                                label="Spesa anticipata di tasca propria (da rimborsare)"
                                className="small fw-semibold"
                                checked={daRimborsare}
                                onChange={(e) => setDaRimborsare(e.target.checked)}
                            />

                            {daRimborsare && (
                                <>
                                    <Form.Group className="mt-2">
                                        <Form.Label className="small text-muted mb-1">
                                            Chi ha anticipato i soldi?
                                        </Form.Label>
                                        {listaProfili.length > 0 ? (
                                            <Form.Select
                                                size="sm"
                                                value={rimborsoA}
                                                onChange={(e) => setRimborsoA(e.target.value)}
                                                required
                                            >
                                                {!listaProfili.some((p) => p.nome === rimborsoA) &&
                                                    rimborsoA && (
                                                        <option value={rimborsoA}>{rimborsoA}</option>
                                                    )}
                                                {listaProfili.map((p) => (
                                                    <option key={p.id || p.nome} value={p.nome}>
                                                        {p.nome}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        ) : (
                                            <Form.Control
                                                type="text"
                                                size="sm"
                                                placeholder="Nome educatore"
                                                required
                                                value={rimborsoA}
                                                onChange={(e) => setRimborsoA(e.target.value)}
                                            />
                                        )}
                                    </Form.Group>

                                    {isModifica && (
                                        <Form.Check
                                            type="switch"
                                            id="switch-gia-rimborsato"
                                            label="Anticipo già saldato / restituito"
                                            className="small fw-semibold text-success mt-2"
                                            checked={rimborsato}
                                            onChange={(e) => setRimborsato(e.target.checked)}
                                        />
                                    )}
                                </>
                            )}
                        </div>
                    )}

                    {/* Caricamento / Gestione Scontrino */}
                    <Form.Group className="mb-1">
                        <Form.Label className="small fw-semibold d-flex align-items-center gap-1">
                            <Receipt size={15} className="text-muted" />
                            <span>Foto Scontrino / Ricevuta (opzionale)</span>
                        </Form.Label>

                        {isModifica &&
                            scontrinoEsistenteUrl &&
                            !rimuoviScontrinoEsistente &&
                            !fileScontrino && (
                                <div className="d-flex align-items-center justify-content-between bg-light border rounded px-2 py-1 mb-2 small">
                                    <a
                                        href={scontrinoEsistenteUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-decoration-none text-truncate"
                                    >
                                        Scontrino attuale allegato
                                    </a>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline-danger"
                                        className="py-0 px-2 d-inline-flex align-items-center gap-1"
                                        onClick={() => setRimuoviScontrinoEsistente(true)}
                                    >
                                        <Trash2 size={13} /> Rimuovi
                                    </Button>
                                </div>
                            )}

                        <Form.Control
                            type="file"
                            size="sm"
                            accept="image/*"
                            onChange={(e) => {
                                setFileScontrino(e.target.files?.[0] || null);
                                setRimuoviScontrinoEsistente(false);
                            }}
                        />

                        {fileScontrino && (
                            <div className="small text-success mt-1 d-flex align-items-center gap-1">
                                <Upload size={13} />
                                <span>Nuovo file pronto: {fileScontrino.name}</span>
                            </div>
                        )}
                    </Form.Group>
                </Modal.Body>

                <Modal.Footer>
                    <Button variant="secondary" onClick={onHide} disabled={salvataggio}>
                        Annulla
                    </Button>
                    <Button
                        variant={tipo === 'uscita' ? 'danger' : 'success'}
                        type="submit"
                        disabled={salvataggio}
                    >
                        {salvataggio
                            ? 'Salvataggio...'
                            : isModifica
                                ? 'Salva modifiche'
                                : tipo === 'uscita'
                                    ? 'Registra Spesa'
                                    : 'Registra Entrata'}
                    </Button>
                </Modal.Footer>
            </Form>
        </Modal>
    );
}