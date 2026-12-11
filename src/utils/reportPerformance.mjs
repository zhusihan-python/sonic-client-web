const androidMetrics = [
  ['System CPU', 'system', 'cpuInfo'],
  ['System Memory', 'system', 'memInfo'],
  ['System Network', 'system', 'networkInfo'],
  ['Process CPU', 'process', 'cpuInfo'],
  ['Process Memory', 'process', 'memInfo'],
  ['Process FPS', 'process', 'fpsInfo'],
  ['Process Threads', 'process', 'threadInfo'],
];

const iosMetrics = [
  ['System CPU', 'sys_cpu'], ['System Memory', 'sys_mem'],
  ['Disk', 'sys_disk'], ['Network', 'sys_network'], ['GPU', 'gpu'],
  ['FPS', 'fps'], ['Process', 'process'],
];

// Count records containing each metric group, independent of its numeric value.
export function summarizePerformance(rows, platform) {
  const records = [];
  let unreadable = 0;
  const metrics = platform === 1 ? androidMetrics : iosMetrics;
  const counts = Object.fromEntries(metrics.map(([label]) => [label, 0]));
  for (const row of rows) {
    let record;
    try {
      record = JSON.parse(row.log);
    } catch {
      unreadable++;
      continue;
    }
    if (!record || typeof record !== 'object' || Array.isArray(record)) {
      unreadable++;
      continue;
    }
    records.push(record);
    for (const [label, group, field] of metrics) {
      if (field ? record[group]?.[field] != null : record.type === group) counts[label]++;
    }
  }
  return { total: rows.length, records, counts, unreadable };
}

// Unknown or malformed records stay visible without being interpreted as success.
export function readPerfEvents(rows) {
  const states = ['enabled', 'disabled', 'started', 'stopped', 'failed', 'notStarted'];
  return rows.map(row => {
    let value;
    try {
      value = JSON.parse(row.log);
    } catch {
      value = null;
    }
    return {
      id: row.id,
      time: row.time,
      state: states.includes(value?.state) ? value.state : 'unknown',
      scope: ['system', 'app'].includes(value?.scope) ? value.scope : 'case',
      code: typeof value?.errorCode === 'string' ? value.errorCode : '',
    };
  });
}
