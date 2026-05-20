/**
 * Map API pipeline responses to UI-friendly shapes for Processing/Review screens.
 */

function relevanceScore(distance) {
  if (distance == null || Number.isNaN(distance)) return 0.85;
  return Math.max(0.55, Math.min(0.99, 1 / (1 + distance)));
}

export function mapClassification(apiClassification) {
  const c = apiClassification || {};
  const primary = c.primary_category || 'Other';
  const secondary = c.secondary_category;
  const rawPriority = (c.priority || 'Medium').toLowerCase();
  const confidenceScore = c.confidence_score ?? 7;

  const tags = [primary];
  if (secondary && secondary !== 'null') tags.push(secondary);
  const entities = c.key_entities || {};
  (entities.order_numbers || []).forEach((o) => tags.push(`Order ${o}`));
  (entities.skus || []).forEach((s) => tags.push(s));

  return {
    category: secondary && secondary !== 'null' ? `${primary} · ${secondary}` : primary,
    tags: [...new Set(tags)].slice(0, 5),
    priority: rawPriority,
    confidence: Math.min(1, Math.max(0, confidenceScore / 10)),
    customerTier: 'Pro · Tier 2',
    sentiment:
      rawPriority === 'high'
        ? 'Time-sensitive — review promptly'
        : 'Standard inquiry',
    raw: c,
  };
}

export function mapKnowledgeDocs(docs) {
  return (docs || []).map((doc) => {
    const name = (doc.source || 'document').replace(/\.txt$/i, '').replace(/_/g, ' ');
    return {
      title: name.charAt(0).toUpperCase() + name.slice(1),
      source: doc.source || 'unknown',
      score: relevanceScore(doc.score),
      snippet:
        (doc.content || '').length > 220
          ? `${doc.content.slice(0, 220)}…`
          : doc.content || '',
      type: doc.type,
    };
  });
}

export function mapTimings(timingsMs) {
  const t = timingsMs || {};
  const cls = ((t.classification_ms || 0) / 1000).toFixed(2);
  const kb = ((t.knowledge_ms || 0) / 1000).toFixed(2);
  const gen = ((t.generation_ms || 0) / 1000).toFixed(2);
  const total = ((t.total_ms || 0) / 1000).toFixed(2);
  return {
    classification: `${cls}s`,
    knowledge: `${kb}s`,
    generation: `${gen}s`,
    total: `${total}s`,
  };
}
