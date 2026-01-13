const candidateServiceTypeLabels = {
  course: "Courses",
  webinar: "Webinars",
  podcast: "Podcasts",
  event: "Events / Seminar",
};

const paymentSourceLabels = {
  "candidate-service": "User Services",
  "candidate-verification": "Verification Payments",
  admin: "Admin Credits",
};

const paymentStatusFilterLabels = {
  completed: "Completed",
  pending: "Pending",
  failed: "Failed",
  refunded: "Refunded",
  processing: "Processing",
};

const toTimestamp = (date, time) => {
  if (!date) return Number.MIN_SAFE_INTEGER;

  const trimmedTime = time?.trim();
  if (!trimmedTime) {
    return new Date(date).getTime();
  }

  const timeMatch = trimmedTime.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
  if (!timeMatch) {
    return new Date(`${date}T${trimmedTime}`).getTime();
  }

  let hours = parseInt(timeMatch[1], 10);
  const minutes = timeMatch[2];
  const meridiem = timeMatch[3]?.toUpperCase();

  if (meridiem === "AM" && hours === 12) {
    hours = 0;
  } else if (meridiem === "PM" && hours < 12) {
    hours += 12;
  }

  const hoursString = String(hours).padStart(2, "0");
  return new Date(`${date}T${hoursString}:${minutes}:00`).getTime();
};

const buildCandidateServicePayments = () => {
  return [];
};

const buildCandidateVerificationPayments = () => {
  return [];
};

const buildAdminPayments = () => {
  return [];
};

export const collectPaymentRecords = () => {
  const candidateService = buildCandidateServicePayments();
  const verification = buildCandidateVerificationPayments();
  const admin = buildAdminPayments();
  return [...candidateService, ...verification, ...admin].sort((a, b) => b.timestamp - a.timestamp);
};

export const computePaymentStats = (records) => {
  const stats = {
    overall: { amount: 0, count: 0 },
    bySource: {
      "candidate-service": { amount: 0, count: 0, label: paymentSourceLabels["candidate-service"] },
      "candidate-verification": {
        amount: 0,
        count: 0,
        label: paymentSourceLabels["candidate-verification"],
      },
      admin: { amount: 0, count: 0, label: paymentSourceLabels.admin },
    },
    candidateServiceByType: {
      course: { amount: 0, count: 0, label: candidateServiceTypeLabels.course },
      webinar: { amount: 0, count: 0, label: candidateServiceTypeLabels.webinar },
      podcast: { amount: 0, count: 0, label: candidateServiceTypeLabels.podcast },
      event: { amount: 0, count: 0, label: candidateServiceTypeLabels.event },
    },
  };

  records.forEach((record) => {
    stats.overall.amount += record.amount;
    stats.overall.count += 1;

    stats.bySource[record.source].amount += record.amount;
    stats.bySource[record.source].count += 1;

    if (record.source === "candidate-service") {
      const type = record.categoryKey;
      if (stats.candidateServiceByType[type]) {
        stats.candidateServiceByType[type].amount += record.amount;
        stats.candidateServiceByType[type].count += 1;
      }
    }
  });

  return stats;
};

export const collectPaymentStatuses = (records) => {
  const uniqueStatuses = new Map();
  records.forEach((record) => {
    uniqueStatuses.set(record.status, paymentStatusFilterLabels[record.status]);
  });
  return Array.from(uniqueStatuses.entries()).map(([key, label]) => ({
    key,
    label,
  }));
};

export const paymentStatusFilters = Object.entries(paymentStatusFilterLabels).map(
  ([key, label]) => ({
    key,
    label,
  })
);

export const paymentCategoryFilters = [
  { key: "ALL", label: "All" },
  { key: "course", label: candidateServiceTypeLabels.course },
  { key: "webinar", label: candidateServiceTypeLabels.webinar },
  { key: "podcast", label: candidateServiceTypeLabels.podcast },
  { key: "event", label: candidateServiceTypeLabels.event },
  { key: "verification", label: "Verification" },
  { key: "admin", label: "Admin Credits" },
];

export const paymentSourceFilters = [
  { key: "all", label: "All Sources" },
  { key: "candidate-service", label: paymentSourceLabels["candidate-service"] },
  { key: "candidate-verification", label: paymentSourceLabels["candidate-verification"] },
  { key: "admin", label: paymentSourceLabels.admin },
];


