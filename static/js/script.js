// ===================================================================
// Amaan Finance — application flow controller
// ===================================================================

const form = document.getElementById('loanForm');
const steps = Array.from(document.querySelectorAll('.form-step'));
const stepperItems = Array.from(document.querySelectorAll('.stepper .step'));
let currentStep = 1;

function goToStep(n) {
  steps.forEach(s => s.classList.toggle('active', Number(s.dataset.stepPanel) === n));
  stepperItems.forEach(s => {
    const idx = Number(s.dataset.step);
    s.classList.toggle('active', idx === n);
    s.classList.toggle('done', idx < n);
  });
  currentStep = n;
  if (n === 4) buildReview();
  document.querySelector('.form-card').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

document.querySelectorAll('.next-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const panel = steps.find(s => Number(s.dataset.stepPanel) === currentStep);
    const inputs = panel.querySelectorAll('input, select');
    for (const el of inputs) {
      if (!el.reportValidity()) return;
    }
    goToStep(currentStep + 1);
  });
});

document.querySelectorAll('.prev-btn').forEach(btn => {
  btn.addEventListener('click', () => goToStep(currentStep - 1));
});

// ---------------- Review summary ----------------
function buildReview() {
  const data = getFormData();
  const reviewList = document.getElementById('reviewList');

  const rows = [
    ['Gender', data.gender],
    ['Marital Status', data.married === 'Yes' ? 'Married' : 'Single'],
    ['Dependents', data.dependents],
    ['Education', data.education],
    ['Employment', data.selfEmployed === 'Yes' ? 'Self-Employed' : 'Salaried'],
    ['Applicant Income', `PKR ${Number(data.applicantIncome).toLocaleString()}`],
    ['Co-applicant Income', `PKR ${Number(data.coapplicantIncome).toLocaleString()}`],
    ['Loan Amount', `PKR ${Number(data.loanAmount).toLocaleString()}k`],
    ['Loan Term', `${data.loanTerm} days`],
    ['Credit History', data.creditHistory === '1' ? 'Meets guidelines' : 'Does not meet guidelines'],
    ['Property Area', data.propertyArea],
  ];

  reviewList.innerHTML = rows.map(([label, value]) => `
    <div><dt>${label}</dt><dd>${value}</dd></div>
  `).join('');
}

function getFormData() {
  const fd = new FormData(form);
  const obj = {};
  fd.forEach((value, key) => obj[key] = value);
  return obj;
}

// ---------------- Live eligibility gauge ----------------
// Rough client-side DBR-style estimate, purely for the live visual —
// the real decision comes from the trained model on submit.
const gaugeFill = document.getElementById('gaugeFill');
const gaugeNumber = document.getElementById('gaugeNumber');
const gaugeHint = document.getElementById('gaugeHint');
const GAUGE_LENGTH = 251;

function updateGauge() {
  const data = getFormData();
  const income = (Number(data.applicantIncome) || 0) + (Number(data.coapplicantIncome) || 0);
  const loanAmountThousands = Number(data.loanAmount) || 0;
  const termDays = Number(data.loanTerm) || 360;

  if (income <= 0 || loanAmountThousands <= 0) {
    gaugeFill.style.strokeDashoffset = GAUGE_LENGTH;
    gaugeNumber.textContent = '0%';
    gaugeHint.textContent = "Fill in the form to see this update in real time.";
    return;
  }

  // approximate monthly installment on a simple basis, just for the live visual
  const termMonths = Math.max(termDays / 30, 1);
  const estMonthlyInstallment = (loanAmountThousands * 1000) / termMonths;
  const dbr = Math.min(estMonthlyInstallment / income, 1); // 0..1
  const comfort = Math.round((1 - dbr) * 100); // higher = more comfortable

  const offset = GAUGE_LENGTH - (GAUGE_LENGTH * comfort) / 100;
  gaugeFill.style.strokeDashoffset = offset;
  gaugeNumber.textContent = `${comfort}%`;

  gaugeFill.style.stroke = comfort > 60 ? 'var(--success)' : comfort > 35 ? 'var(--gold)' : 'var(--danger)';

  if (comfort > 60) gaugeHint.textContent = "Healthy margin between income and installment.";
  else if (comfort > 35) gaugeHint.textContent = "Manageable, but worth reviewing loan size or term.";
  else gaugeHint.textContent = "Installment looks tight relative to income.";
}

form.addEventListener('input', updateGauge);
updateGauge();

// ---------------- Submit → real backend prediction ----------------
const resultPanel = document.getElementById('resultPanel');
const submitBtn = document.getElementById('submitBtn');

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = getFormData();

  submitBtn.disabled = true;
  submitBtn.textContent = 'Scoring your application…';

  try {
    const res = await fetch('/predict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });

    const result = await res.json();

    if (result.error) {
      alert('Something went wrong: ' + result.error);
      submitBtn.disabled = false;
      submitBtn.textContent = 'Get instant decision →';
      return;
    }

    showResult(result);
  } catch (err) {
    alert('Could not reach the prediction server. Is app.py running?');
    submitBtn.disabled = false;
    submitBtn.textContent = 'Get instant decision →';
  }
});

function showResult(result) {
  form.style.display = 'none';
  resultPanel.classList.add('active');

  const icon = document.getElementById('resultIcon');
  const title = document.getElementById('resultTitle');
  const sub = document.getElementById('resultSub');
  const barFill = document.getElementById('resultBarFill');
  const approveProb = document.getElementById('approveProb');
  const rejectProb = document.getElementById('rejectProb');

  if (result.approved) {
    icon.className = 'result-icon approved';
    icon.textContent = '✓';
    title.textContent = 'Loan Approved';
    sub.textContent = `Amaan Finance's model estimates a ${result.approve_probability}% likelihood of approval based on your profile.`;
    barFill.style.background = 'var(--success)';
  } else {
    icon.className = 'result-icon rejected';
    icon.textContent = '✕';
    title.textContent = 'Loan Not Approved';
    sub.textContent = `Amaan Finance's model estimates only a ${result.approve_probability}% likelihood of approval based on your profile.`;
    barFill.style.background = 'var(--danger)';
  }

  barFill.style.width = `${result.approve_probability}%`;
  approveProb.textContent = `Approve: ${result.approve_probability}%`;
  rejectProb.textContent = `Reject: ${result.reject_probability}%`;
}

document.getElementById('restartBtn').addEventListener('click', () => {
  form.reset();
  form.style.display = 'block';
  resultPanel.classList.remove('active');
  submitBtn.disabled = false;
  submitBtn.textContent = 'Get instant decision →';
  updateGauge();
  goToStep(1);
});
