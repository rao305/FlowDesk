import React, { useState, useEffect, useRef } from 'react';
import Header from './components/Header';
import IncomingScreen from './components/IncomingScreen';
import ProcessingScreen from './components/ProcessingScreen';
import ReviewScreen from './components/ReviewScreen';
import { TICKETS } from './data/mockData';
import { processTicket } from './utils/api';
import { buildTicketMessage } from './utils/ticketMessage';
import { mapClassification, mapKnowledgeDocs, mapTimings } from './utils/mapPipeline';

function App() {
  const [tab, setTab] = useState('incoming');
  const [tickets, setTickets] = useState(TICKETS);
  const [activeTicket, setActiveTicket] = useState(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [reviewTicket, setReviewTicket] = useState(null);
  const [pipeline, setPipeline] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [processError, setProcessError] = useState(null);
  const timersRef = useRef([]);
  const processIdRef = useRef(0);

  const clearTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  };

  const startProcessing = (ticket) => {
    clearTimers();
    const runId = ++processIdRef.current;

    setActiveTicket(ticket);
    setReviewTicket(null);
    setPipeline(null);
    setProcessError(null);
    setStepIdx(0);
    setTab('processing');
    setProcessing(true);

    const message = buildTicketMessage(ticket);

    processTicket({ ticket_id: ticket.id, customer_message: message })
      .then((result) => {
        if (processIdRef.current !== runId) return;

        const mapped = {
          classification: mapClassification(result.classification),
          knowledgeDocs: mapKnowledgeDocs(result.knowledge_docs),
          draftText: result.draft?.response_text || '',
          draftMeta: result.draft || {},
          orderData: result.order_data,
          timings: mapTimings(result.timings_ms),
          rawClassification: result.classification,
        };

        setPipeline(mapped);
        setStepIdx(1);
        timersRef.current.push(setTimeout(() => setStepIdx(2), 500));
        timersRef.current.push(setTimeout(() => setStepIdx(3), 1000));
      })
      .catch((err) => {
        if (processIdRef.current !== runId) return;
        setProcessError(err.message || 'Processing failed');
      })
      .finally(() => {
        if (processIdRef.current === runId) {
          setProcessing(false);
        }
      });
  };

  const continueToReview = () => {
    if (!activeTicket || !pipeline) return;
    setReviewTicket({ ticket: activeTicket, pipeline });
    setTab('review');
  };

  const cancelProcessing = () => {
    processIdRef.current += 1;
    clearTimers();
    setProcessing(false);
    setActiveTicket(null);
    setPipeline(null);
    setProcessError(null);
    setStepIdx(0);
    setTab('incoming');
  };

  const onSent = (ticket) => {
    setTickets((prev) => prev.filter((x) => x.id !== ticket.id));
    setActiveTicket(null);
    setReviewTicket(null);
    setPipeline(null);
    setProcessError(null);
    setStepIdx(0);
    setTab('incoming');
  };

  const updatePipelineDraft = (draftText, draftMeta) => {
    setPipeline((prev) =>
      prev ? { ...prev, draftText, draftMeta: draftMeta || prev.draftMeta } : prev
    );
    setReviewTicket((prev) =>
      prev
        ? {
            ...prev,
            pipeline: {
              ...prev.pipeline,
              draftText,
              draftMeta: draftMeta || prev.pipeline.draftMeta,
            },
          }
        : prev
    );
  };

  useEffect(() => () => clearTimers(), []);

  return (
    <div className="min-h-screen">
      <Header
        tab={tab}
        onTab={(id) => setTab(id)}
        queueCount={tickets.length}
        processingCount={activeTicket ? 1 : 0}
        reviewCount={reviewTicket ? 1 : 0}
      />

      {tab === 'incoming' && (
        <IncomingScreen
          tickets={tickets}
          onProcess={startProcessing}
          processingId={activeTicket?.id}
        />
      )}
      {tab === 'processing' && (
        <ProcessingScreen
          ticket={activeTicket}
          stepIdx={stepIdx}
          processing={processing}
          error={processError}
          pipeline={pipeline}
          onCancel={cancelProcessing}
          onContinue={continueToReview}
          onRetry={() => activeTicket && startProcessing(activeTicket)}
        />
      )}
      {tab === 'review' && (
        <ReviewScreen
          ticket={reviewTicket?.ticket}
          pipeline={reviewTicket?.pipeline}
          onBack={() => setTab('incoming')}
          onSent={onSent}
          onPipelineUpdate={updatePipelineDraft}
        />
      )}

      <footer
        className="max-w-[1440px] mx-auto px-8 py-6 flex items-center justify-between text-[11px]"
        style={{ color: 'var(--muted)' }}
      >
        <div>FlowDesk</div>
        <div className="flex items-center gap-3">
          <span>React · FastAPI</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
