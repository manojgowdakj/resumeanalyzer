const statusEl = document.getElementById('status');
const fileForm = document.getElementById('file-form');
const textForm = document.getElementById('text-form');
const uploadButton = document.getElementById('uploadButton');
const analyzeTextButton = document.getElementById('analyzeTextButton');
const resumeFileInput = document.getElementById('resumeFile');
const resumeTextInput = document.getElementById('resumeText');
const resultsEl = document.getElementById('results');
const errorMessageEl = document.getElementById('errorMessage');
const clearButton = document.getElementById('clearButton');
const tabButtons = document.querySelectorAll('.tab-button');

const API_BASE = window.location.origin;

function setStatus(text) {
  statusEl.textContent = text;
}

function showError(message) {
  errorMessageEl.textContent = message;
  errorMessageEl.hidden = false;
}

function clearError() {
  errorMessageEl.hidden = true;
  errorMessageEl.textContent = '';
}

function renderResults(data) {
  if (!data || !data.analysis) {
    resultsEl.innerHTML = '<p class="placeholder">No analysis available.</p>';
    return;
  }

  const analysis = data.analysis;
  const buildList = (items) => {
    if (!items || items.length === 0) return '<p class="placeholder">No items found.</p>';
    return `<ul>${items.map(item => `<li>${item}</li>`).join('')}</ul>`;
  };

  const renderPills = (items) => {
    if (!items || items.length === 0) return '<p class="placeholder">No keywords found.</p>';
    return items.map(item => `<span class="analysis-pill">${item}</span>`).join('');
  };

  resultsEl.innerHTML = `
    <div class="analysis-block">
      <h3>Summary</h3>
      <p>${analysis.summary || 'No summary returned.'}</p>
    </div>

    <div class="analysis-block analysis-columns">
      <div>
        <h3>Strengths</h3>
        ${buildList(analysis.strengths)}
      </div>
      <div>
        <h3>Weaknesses</h3>
        ${buildList(analysis.weaknesses)}
      </div>
    </div>

    <div class="analysis-block analysis-columns">
      <div>
        <h3>Technical Skills</h3>
        ${renderPills(analysis.skills?.technical)}
      </div>
      <div>
        <h3>Soft Skills</h3>
        ${renderPills(analysis.skills?.soft)}
      </div>
    </div>

    <div class="analysis-block analysis-columns">
      <div>
        <h3>Experience</h3>
        <p>Years: ${analysis.experience?.years ?? 'N/A'}</p>
        ${buildList(analysis.experience?.highlights)}
      </div>
      <div>
        <h3>Education</h3>
        ${buildList(analysis.education?.degrees)}
        ${buildList(analysis.education?.institutions)}
      </div>
    </div>

    <div class="analysis-block">
      <h3>Recommendations</h3>
      ${buildList(analysis.recommendations)}
    </div>

    <div class="analysis-block">
      <h3>Keywords</h3>
      <div>${renderPills(analysis.keywords)}</div>
    </div>
  `;
}

async function analyzeFile() {
  clearError();
  const file = resumeFileInput.files[0];
  if (!file) {
    showError('Please select a resume file first.');
    return;
  }

  const formData = new FormData();
  formData.append('resume', file);

  setStatus('Uploading file and analyzing...');
  try {
    const response = await fetch(`${API_BASE}/analyze`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => null);
      throw new Error(errorData?.error || 'Upload failed');
    }

    const data = await response.json();
    renderResults(data);
    setStatus('Analysis complete');
  } catch (error) {
    showError(error.message || 'Analysis request failed.');
    setStatus('Ready to analyze');
  }
}

async function analyzeText() {
  clearError();
  const resumeText = resumeTextInput.value.trim();
  if (!resumeText) {
    showError('Please paste resume text first.');
    return;
  }

  setStatus('Analyzing text...');
  try {
    const response = await fetch(`${API_BASE}/analyze-text`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ resumeText }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => null);
      throw new Error(errorData?.error || 'Text analysis failed');
    }

    const data = await response.json();
    renderResults(data);
    setStatus('Analysis complete');
  } catch (error) {
    showError(error.message || 'Analysis request failed.');
    setStatus('Ready to analyze');
  }
}

function switchTab(targetId) {
  tabButtons.forEach((button) => {
    button.classList.toggle('active', button.dataset.target === targetId);
  });
  [fileForm, textForm].forEach((section) => {
    section.classList.toggle('active', section.id === targetId);
  });
}

function clearResults() {
  clearError();
  resumeFileInput.value = '';
  resumeTextInput.value = '';
  resultsEl.innerHTML = '<p class="placeholder">Submit a resume file or text to see analysis here.</p>';
  setStatus('Ready to analyze');
}

uploadButton.addEventListener('click', analyzeFile);
analyzeTextButton.addEventListener('click', analyzeText);
clearButton.addEventListener('click', clearResults);

for (const button of tabButtons) {
  button.addEventListener('click', () => switchTab(button.dataset.target));
}
