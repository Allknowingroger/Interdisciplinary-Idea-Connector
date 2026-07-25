/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// --- Fields Definition ---
const FIELDS = [
  "Agriculture", "Anthropology", "Architecture", "Art", "Astronomy",
  "Biology", "Chemistry", "Computer Science", "Culinary Arts", "Dance",
  "Data Science", "Economics", "Education", "Engineering", "Environmental Science",
  "Fashion Design", "Film Studies", "Game Design", "Genetics", "Geography",
  "History", "Kinesiology", "Law", "Linguistics", "Literature",
  "Material Science", "Mathematics", "Medicine", "Music", "Mythology",
  "Neuroscience", "Philosophy", "Physics", "Political Science", "Psychology",
  "Robotics", "Sociology", "Technology", "Theatre", "Urban Planning"
];

// --- DOM Elements ---
const field1Select = document.getElementById('field1') as HTMLSelectElement;
const field2Select = document.getElementById('field2') as HTMLSelectElement;
const connectButton = document.getElementById('connectButton') as HTMLButtonElement;
const surpriseButton = document.getElementById('surpriseButton') as HTMLButtonElement;
const resultDiv = document.getElementById('result') as HTMLDivElement;

/**
 * Populates the select dropdowns with available fields.
 */
function populateSelects() {
  field1Select.innerHTML = '';
  field2Select.innerHTML = '';

  const placeholder1 = document.createElement('option');
  placeholder1.value = "";
  placeholder1.textContent = "Select First Field";
  placeholder1.disabled = true;
  placeholder1.selected = true;
  field1Select.appendChild(placeholder1);

  const placeholder2 = document.createElement('option');
  placeholder2.value = "";
  placeholder2.textContent = "Select Second Field";
  placeholder2.disabled = true;
  placeholder2.selected = true;
  field2Select.appendChild(placeholder2);

  FIELDS.forEach(field => {
    const option1 = document.createElement('option');
    option1.value = field;
    option1.textContent = field;
    field1Select.appendChild(option1);

    const option2 = document.createElement('option');
    option2.value = field;
    option2.textContent = field;
    field2Select.appendChild(option2);
  });
}

/**
 * Updates button enablement and status prompt based on selected values.
 */
function updateButtonState() {
  const field1 = field1Select.value;
  const field2 = field2Select.value;

  if (field1 && field2 && field1 !== field2) {
    connectButton.disabled = false;
  } else {
    connectButton.disabled = true;
    if (!field1 || !field2) {
      resultDiv.innerHTML = '<p style="color: #7f8c8d; width: 100%; text-align: center;">Please select two different fields to begin.</p>';
    } else if (field1 === field2) {
      resultDiv.innerHTML = '<p style="color: #e74c3c; width: 100%; text-align: center;">Please select two distinct fields of study.</p>';
    }
  }
}

interface ConnectionResult {
  title: string;
  summary: string;
  description: string;
  keyApplications: string[];
  imagePrompt?: string;
  svgDiagram?: string;
  url: string;
  imageUrl?: string | null;
}

/**
 * Sends request to backend server API to generate the interdisciplinary connection.
 */
async function connectIdeas() {
  const field1 = field1Select.value;
  const field2 = field2Select.value;

  if (!field1 || !field2 || field1 === field2) {
    resultDiv.innerHTML = '<p style="color: #e74c3c; width: 100%; text-align: center;">Please select two distinct fields.</p>';
    return;
  }

  setLoading(true, field1, field2);

  try {
    const response = await fetch('/api/connect', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ field1, field2 })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to connect ideas.');
    }

    displayResult(data as ConnectionResult);

  } catch (error) {
    console.error("Connect ideas error:", error);
    const errorMessage = error instanceof Error ? error.message : 'An error occurred. Please try again.';
    resultDiv.innerHTML = `
      <div style="width: 100%; text-align: center; color: #c0392b; padding: 20px;">
        <h3 style="margin-top: 0;">Connection Failed</h3>
        <p>${errorMessage}</p>
        <button onclick="window.location.reload()" style="margin-top: 10px; background: #e74c3c; color: white; border: none; padding: 8px 16px; border-radius: 6px; cursor: pointer;">
          Retry
        </button>
      </div>
    `;
  } finally {
    setLoading(false, field1, field2);
  }
}

/**
 * Updates UI loading state.
 */
function setLoading(isLoading: boolean, field1: string, field2: string) {
  connectButton.disabled = isLoading;
  surpriseButton.disabled = isLoading;

  if (isLoading) {
    resultDiv.innerHTML = `
      <div class="loader" style="width: 100%;">
        <div class="spinner"></div>
        <p style="font-weight: 500; color: #2c3e50;">Synthesizing ${field1} & ${field2}...</p>
        <p style="font-size: 13px; color: #95a5a6; margin-top: -5px;">Exploring cross-disciplinary paradigms and generating visual representation</p>
      </div>
    `;
  }
}

/**
 * Renders the generated interdisciplinary result.
 */
function displayResult(result: ConnectionResult) {
  const applicationsHtml = (result.keyApplications || [])
    .map(app => `<li>${app}</li>`)
    .join('');

  let visualHtml = '';

  if (result.imageUrl) {
    visualHtml = `<img src="${result.imageUrl}" alt="${result.title}" class="connection-image" />`;
  } else if (result.svgDiagram) {
    visualHtml = `<div class="diagram-container">${result.svgDiagram}</div>`;
  }

  resultDiv.innerHTML = `
    <div class="result-content">
      <h2>${result.title}</h2>
      
      <div class="summary-badge">
        <strong>Overview:</strong> ${result.summary}
      </div>

      ${visualHtml}

      <div class="section-heading">Detailed Synthesis</div>
      <p class="description-text">${result.description}</p>

      ${applicationsHtml ? `
        <div class="section-heading">Key Applications & Impacts</div>
        <ul class="applications-list">
          ${applicationsHtml}
        </ul>
      ` : ''}

      ${result.url ? `
        <a href="${result.url}" target="_blank" rel="noopener noreferrer" class="external-link">
          Explore Research &amp; Further Reading &rarr;
        </a>
      ` : ''}
    </div>
  `;
}

/**
 * Handles the "Surprise Me!" button click.
 */
async function handleSurprise() {
  let index1 = Math.floor(Math.random() * FIELDS.length);
  let index2 = Math.floor(Math.random() * FIELDS.length);

  while (index1 === index2) {
    index2 = Math.floor(Math.random() * FIELDS.length);
  }

  field1Select.value = FIELDS[index1];
  field2Select.value = FIELDS[index2];

  updateButtonState();
  await connectIdeas();
}

/**
 * Initializes app event listeners and initial UI states.
 */
function init() {
  populateSelects();
  field1Select.addEventListener('change', updateButtonState);
  field2Select.addEventListener('change', updateButtonState);
  connectButton.addEventListener('click', connectIdeas);
  surpriseButton.addEventListener('click', handleSurprise);
  updateButtonState();
}

// Start application
init();
