import { Row, Col, Card, Table } from 'react-bootstrap';
import { PiggyBank } from 'lucide-react';

export default function AdminDashboard({ gruppiConStats }) {
    // Calcolo dei totali globali
    const totali = gruppiConStats.reduce(
        (acc, g) => ({
            liquiditaTotale: acc.liquiditaTotale + g.saldoAttuale,
            preventiviTotali: acc.preventiviTotali + g.preventiviUscita,
        }),
        { liquiditaTotale: 0, preventiviTotali: 0 }
    );

    const disponibilitaNetta = totali.liquiditaTotale - totali.preventiviTotali;

    return (
        <>
            {/* KPI Globali */}
            <Row className="g-3 mb-4">
                <Col md={4}>
                    <Card className="border-0 shadow-sm h-100 border-start border-4 border-primary">
                        <Card.Body>
                            <div className="text-muted small fw-semibold text-uppercase">
                                Liquidità Totale AC (Reale)
                            </div>
                            <div className="fs-2 fw-bold text-primary mt-1">
                                € {totali.liquiditaTotale.toFixed(2)}
                            </div>
                            <div className="small text-muted">
                                Somma di Riserva Centrale + Casse Gruppi
                            </div>
                        </Card.Body>
                    </Card>
                </Col>

                <Col md={4}>
                    <Card className="border-0 shadow-sm h-100 border-start border-4 border-warning">
                        <Card.Body>
                            <div className="text-muted small fw-semibold text-uppercase">
                                Preventivi in sospeso
                            </div>
                            <div className="fs-2 fw-bold text-warning mt-1">
                                € {totali.preventiviTotali.toFixed(2)}
                            </div>
                            <div className="small text-muted">
                                Spese già messe in conto dai gruppi
                            </div>
                        </Card.Body>
                    </Card>
                </Col>

                <Col md={4}>
                    <Card className="border-0 shadow-sm h-100 border-start border-4 border-success">
                        <Card.Body>
                            <div className="text-muted small fw-semibold text-uppercase">
                                Disponibilità Previsionale Netta
                            </div>
                            <div className="fs-2 fw-bold text-success mt-1">
                                € {disponibilitaNetta.toFixed(2)}
                            </div>
                            <div className="small text-muted">
                                Liquidità tolte le spese preventivate
                            </div>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            {/* Tabella Riepilogo Casse per Gruppo */}
            <Card className="border-0 shadow-sm mb-4">
                <Card.Header className="bg-white py-3 d-flex align-items-center gap-2">
                    <PiggyBank size={20} className="text-primary" />
                    <span className="fw-bold">Situazione Dettagliata Casse e Gruppi</span>
                </Card.Header>
                <Table responsive hover className="mb-0 align-middle">
                    <thead className="table-light small text-uppercase">
                        <tr>
                            <th>Cassa / Gruppo</th>
                            <th className="text-end">Budget Iniziale</th>
                            <th className="text-end text-success">+ Entrate</th>
                            <th className="text-end text-danger">- Uscite</th>
                            <th className="text-end fw-bold">Saldo Attuale</th>
                            <th className="text-end text-warning">Preventivi</th>
                            <th className="text-end">Previsionale</th>
                        </tr>
                    </thead>
                    <tbody>
                        {gruppiConStats.map((g) => (
                            <tr key={g.id}>
                                <td className="fw-semibold">{g.nome}</td>
                                <td className="text-end">€ {g.budgetIniziale.toFixed(2)}</td>
                                <td className="text-end text-success">
                                    + € {g.entrateEffettive.toFixed(2)}
                                </td>
                                <td className="text-end text-danger">
                                    - € {g.usciteEffettive.toFixed(2)}
                                </td>
                                <td className="text-end fw-bold fs-6">
                                    € {g.saldoAttuale.toFixed(2)}
                                </td>
                                <td className="text-end text-warning">
                                    € {g.preventiviUscita.toFixed(2)}
                                </td>
                                <td className="text-end text-muted">
                                    € {g.saldoPrevisionale.toFixed(2)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </Table>
            </Card>
        </>
    );
}