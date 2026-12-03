import { useState } from 'react';
import { Card, Table, Badge, Button, Form } from 'react-bootstrap';
import { CheckCircle2, Clock, Check, X, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

export default function MovimentiTable({
    movimenti,
    setMovimenti,
    gruppi,
    ruoloAttivo,
}) {
    const [filtroGruppoAdmin, setFiltroGruppoAdmin] = useState('tutti');
    const isAdmin = ruoloAttivo === 'admin';

    const handleConfermaPreventivo = async (idMovimento) => {
        const { error } = await supabase
            .from('movimenti')
            .update({ stato: 'effettivo' })
            .eq('id', idMovimento);

        if (error) {
            alert('Errore nella conferma: ' + error.message);
            return;
        }

        setMovimenti((prev) =>
            prev.map((m) => (m.id === idMovimento ? { ...m, stato: 'effettivo' } : m))
        );
    };

    const handleEliminaMovimento = async (idMovimento, isPreventivo = false) => {
        const messaggio = isPreventivo
            ? 'Vuoi rifiutare ed eliminare questo preventivo?'
            : 'Sei sicuro di voler eliminare definitivamente questo movimento?';

        if (!window.confirm(messaggio)) return;

        const { error } = await supabase
            .from('movimenti')
            .delete()
            .eq('id', idMovimento);

        if (error) {
            alert('Errore durante l\'eliminazione: ' + error.message);
            return;
        }

        setMovimenti((prev) => prev.filter((m) => m.id !== idMovimento));
    };

    const movimentiVisibili = movimenti
        .filter((m) => {
            if (!isAdmin) return m.gruppoId === ruoloAttivo;
            if (filtroGruppoAdmin !== 'tutti') return m.gruppoId === filtroGruppoAdmin;
            return true;
        })
        .sort((a, b) => new Date(b.data) - new Date(a.data));

    return (
        <Card className="border-0 shadow-sm">
            <Card.Header className="bg-white py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
                <span className="fw-bold">Registro Movimenti & Preventivi</span>

                {isAdmin && (
                    <Form.Select
                        size="sm"
                        style={{ maxWidth: '220px' }}
                        value={filtroGruppoAdmin}
                        onChange={(e) => setFiltroGruppoAdmin(e.target.value)}
                    >
                        <option value="tutti">Tutti i gruppi</option>
                        {gruppi.map((g) => (
                            <option key={g.id} value={g.id}>
                                Solo: {g.nome}
                            </option>
                        ))}
                    </Form.Select>
                )}
            </Card.Header>

            <Table responsive hover className="mb-0 align-middle">
                <thead className="table-light small text-uppercase">
                    <tr>
                        {isAdmin && <th>Data</th>}
                        {isAdmin && <th>Gruppo</th>}
                        <th>Descrizione</th>
                        <th>Categoria</th>
                        {isAdmin && <th>Stato</th>}
                        <th className="text-end">Importo</th>
                        <th className="text-end">Azioni</th>
                    </tr>
                </thead>
                <tbody>
                    {movimentiVisibili.length === 0 ? (
                        <tr>
                            <td colSpan={isAdmin ? 7 : 4} className="text-center text-muted py-4">
                                Nessun movimento registrato.
                            </td>
                        </tr>
                    ) : (
                        movimentiVisibili.map((m) => {
                            const nomeGruppo =
                                gruppi.find((g) => g.id === m.gruppoId)?.nome || m.gruppoId;
                            return (
                                <tr
                                    key={m.id}
                                    className={m.stato === 'preventivo' ? 'table-warning' : ''}
                                >
                                    {isAdmin && <td className="small text-muted">{m.data}</td>}

                                    {isAdmin && (
                                        <td>
                                            <Badge bg="light" text="dark" className="border">
                                                {nomeGruppo}
                                            </Badge>
                                        </td>
                                    )}

                                    <td className="fw-medium">
                                        <div>{m.descrizione}</div>
                                        <div className="d-flex flex-wrap align-items-center gap-2 mt-1">
                                            {m.autoreNome && (
                                                <span className="text-muted small" style={{ fontSize: '0.75rem' }}>
                                                    Inserito da: {m.autoreNome}
                                                </span>
                                            )}
                                            {m.rimborsoA && !m.rimborsato && (
                                                <Badge bg="warning" text="dark" style={{ fontSize: '0.7rem' }}>
                                                    Da rimborsare a: {m.rimborsoA}
                                                </Badge>
                                            )}
                                            {m.rimborsoA && m.rimborsato && (
                                                <Badge bg="light" text="muted" className="border" style={{ fontSize: '0.7rem' }}>
                                                    Rimborsato a: {m.rimborsoA}
                                                </Badge>
                                            )}
                                        </div>
                                    </td>

                                    <td>
                                        <span className="badge bg-secondary bg-opacity-10 text-secondary">
                                            {m.categoria}
                                        </span>
                                    </td>

                                    {isAdmin && (
                                        <td>
                                            {m.stato === 'effettivo' ? (
                                                <Badge bg="success" className="d-inline-flex align-items-center gap-1">
                                                    <CheckCircle2 size={12} /> Effettivo
                                                </Badge>
                                            ) : (
                                                <Badge bg="warning" text="dark" className="d-inline-flex align-items-center gap-1">
                                                    <Clock size={12} /> Preventivo
                                                </Badge>
                                            )}
                                        </td>
                                    )}

                                    <td
                                        className={`text-end fw-bold text-nowrap ${m.tipo === 'entrata' ? 'text-success' : 'text-danger'
                                            }`}
                                    >
                                        {m.tipo === 'entrata' ? '+' : '-'} € {m.importo.toFixed(2)}
                                    </td>

                                    <td className="text-end text-nowrap">
                                        {m.stato === 'preventivo' ? (
                                            <div className="d-inline-flex gap-1">
                                                <Button
                                                    size="sm"
                                                    variant="success"
                                                    onClick={() => handleConfermaPreventivo(m.id)}
                                                    title="Approva preventivo e rendilo effettivo"
                                                    aria-label="Approva preventivo"
                                                >
                                                    <Check size={16} />
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="outline-danger"
                                                    onClick={() => handleEliminaMovimento(m.id, true)}
                                                    title="Non approvare ed elimina preventivo"
                                                    aria-label="Rifiuta preventivo"
                                                >
                                                    <X size={16} />
                                                </Button>
                                            </div>
                                        ) : (
                                            isAdmin && (
                                                <Button
                                                    size="sm"
                                                    variant="outline-danger"
                                                    onClick={() => handleEliminaMovimento(m.id, false)}
                                                    title="Elimina movimento"
                                                    aria-label="Elimina movimento"
                                                >
                                                    <Trash2 size={16} />
                                                </Button>
                                            )
                                        )}
                                    </td>
                                </tr>
                            );
                        })
                    )}
                </tbody>
            </Table>
        </Card>
    );
}