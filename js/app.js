// Initialize Lucide Icons
try {
  lucide.createIcons();
} catch (e) {
  console.warn("Lucide icons error:", e);
}

// Elements
const navbar = document.getElementById('navbar');
const themeToggle = document.getElementById('themeToggle');
const mobileMenuBtn = document.getElementById('mobileMenuBtn');
const navLinks = document.getElementById('navLinks');
const htmlEl = document.documentElement;

// ==========================================
// UI & INTERACTIONS
// ==========================================

// Navbar Scroll Effect
window.addEventListener('scroll', () => {
  if (window.scrollY > 50) {
    if (navbar) navbar.classList.add('scrolled');
  } else {
    if (navbar) navbar.classList.remove('scrolled');
  }
});

// Mobile Menu Toggle
if (mobileMenuBtn) {
  mobileMenuBtn.addEventListener('click', () => {
    if (navLinks) navLinks.classList.toggle('active');
  });
}

// Close mobile menu when clicking a link
if (navLinks) {
  navLinks.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('active');
    });
  });
}

// Theme Toggle
let savedTheme = 'dark';
try {
  savedTheme = localStorage.getItem('ecowatt-theme') || 'dark';
} catch (e) {}
htmlEl.setAttribute('data-theme', savedTheme);
updateThemeIcon(savedTheme);

if (themeToggle) {
  themeToggle.addEventListener('click', () => {
    const currentTheme = htmlEl.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    htmlEl.setAttribute('data-theme', newTheme);
    try {
      localStorage.setItem('ecowatt-theme', newTheme);
    } catch (e) {}
    updateThemeIcon(newTheme);
    
    // Update charts theme
    updateChartsTheme();
  });
}

function updateThemeIcon(theme) {
  try {
    if (!themeToggle) return;
    const icon = themeToggle.querySelector('i');
    if (theme === 'dark') {
      icon.setAttribute('data-lucide', 'sun');
    } else {
      icon.setAttribute('data-lucide', 'moon');
    }
    lucide.createIcons();
  } catch(e) { console.warn("Theme icon update error:", e); }
}

// Scroll Reveal Animations
const revealElements = document.querySelectorAll('.reveal');

function checkReveal() {
  const triggerBottom = window.innerHeight * 0.85;
  
  revealElements.forEach(el => {
    const elTop = el.getBoundingClientRect().top;
    
    if (elTop < triggerBottom) {
      el.classList.add('active');
    }
  });
}

window.addEventListener('scroll', checkReveal);
setTimeout(checkReveal, 100);

// Number animation helper
function animateSimpleNumber(obj, start, end, duration) {
  if (!obj) return;
  let startTimestamp = null;
  const step = (timestamp) => {
    if (!startTimestamp) startTimestamp = timestamp;
    const progress = Math.min((timestamp - startTimestamp) / duration, 1);
    obj.innerHTML = Math.floor(progress * (end - start) + start);
    if (progress < 1) {
      window.requestAnimationFrame(step);
    }
  };
  window.requestAnimationFrame(step);
}

// Initial Hero Animation
const heroScoreVal = document.getElementById('heroScoreVal');
if (heroScoreVal) {
  setTimeout(() => animateSimpleNumber(heroScoreVal, 0, 76, 1500), 500);
}

// ==========================================
// DEMO LOGIC & CALCULATIONS
// ==========================================

// Inputs
const inpHousehold = document.getElementById('inpHousehold');
const inpAC = document.getElementById('inpAC');
const inpTemp = document.getElementById('inpTemp');
const inpPrevious = document.getElementById('inpPrevious');
const appliances = document.querySelectorAll('.appliance-card');
const btnPredict = document.getElementById('btnPredict');

// Displays
const valHousehold = document.getElementById('valHousehold');
const valAC = document.getElementById('valAC');
const valTemp = document.getElementById('valTemp');

// Results
const resTotal = document.getElementById('resTotal');
const resStatus = document.getElementById('resStatus');
const resFactor = document.getElementById('resFactor');
const resSaving = document.getElementById('resSaving');
const resInsight = document.getElementById('resInsight');

if (inpHousehold) {
  inpHousehold.addEventListener('input', (e) => {
    if (valHousehold) valHousehold.textContent = `${e.target.value} ${e.target.value == 1 ? 'person' : 'people'}`;
  });
}

if (inpAC) {
  inpAC.addEventListener('input', (e) => {
    if (valAC) valAC.textContent = `${e.target.value} hours/day`;
    const simAC = document.getElementById('simAC');
    if (simAC) {
      simAC.value = e.target.value;
      const simACVal = document.getElementById('simACVal');
      if (simACVal) simACVal.textContent = `${e.target.value} hours/day`;
      // Trigger what-if calculation if already predicted once
      if (currentPrediction !== 0) triggerWhatIfUpdate();
    }
  });
}

if (inpTemp) {
  inpTemp.addEventListener('input', (e) => {
    if (valTemp) valTemp.textContent = `${e.target.value}°C`;
  });
}

if (appliances) {
  appliances.forEach(app => {
    app.addEventListener('click', () => {
      app.classList.toggle('active');
    });
  });
}

// Global state
let currentPrediction = 395; 
let currentBreakdown = [46, 14, 12, 8, 20];
let currentData = null;

function calculatePrediction() {
  const household = inpHousehold ? parseInt(inpHousehold.value) : 4;
  const acHours = inpAC ? parseInt(inpAC.value) : 9;
  const temp = inpTemp ? parseInt(inpTemp.value) : 36;
  const previous = inpPrevious ? (parseInt(inpPrevious.value) || 300) : 340;
  
  let activeAppliances = 0;
  let hasAC = false;
  appliances.forEach(app => {
    if (app.classList.contains('active')) {
      activeAppliances++;
      if (app.dataset.type === 'ac') hasAC = true;
    }
  });

  let baseUsage = previous * 0.7; 
  const householdFactor = Math.max(0, household - 2) * 0.05 * previous;
  const tempFactor = Math.max(0, temp - 25) * 2; 
  const acUsage = hasAC ? (acHours * 2 * 30) + (acHours * tempFactor) : 0; 
  const applianceOverhead = activeAppliances * 15; 
  
  let predicted = Math.round(baseUsage + householdFactor + acUsage + applianceOverhead);
  currentPrediction = predicted;
  
  const total = predicted || 1;
  const acPct = hasAC ? Math.round((acUsage / total) * 100) : 0;
  const fridgePct = Math.round((45 / total) * 100);
  const lightPct = Math.round(((household * 15) / total) * 100);
  const tvPct = Math.round((20 / total) * 100);
  const otherPct = Math.max(0, 100 - (acPct + fridgePct + lightPct + tvPct));
  
  currentBreakdown = [acPct, fridgePct, lightPct, tvPct, otherPct];
  
  let mainFactor = 'Base Usage';
  let factorSaving = 0;
  
  if (acUsage > (applianceOverhead + householdFactor)) {
    mainFactor = 'AC Usage';
    factorSaving = Math.round(acUsage * 0.15); 
  } else if (applianceOverhead > householdFactor) {
    mainFactor = 'Appliance Usage';
    factorSaving = Math.round(applianceOverhead * 0.2); 
  } else {
    mainFactor = 'Household Size';
    factorSaving = Math.round(householdFactor * 0.1); 
  }
  
  return { predicted, previous, acUsage, hasAC, acHours, mainFactor, factorSaving, activeAppliances };
}

if (btnPredict) {
  btnPredict.addEventListener('click', () => {
    const resultContainer = document.querySelector('.demo-result-container');
    btnPredict.innerHTML = '<i data-lucide="loader-2" class="lucide-spin"></i> Analyzing...';
    try { lucide.createIcons(); } catch(e) {}
    
    setTimeout(() => {
      const data = calculatePrediction();
      currentData = data;
      
      if (window.innerWidth < 768 && resultContainer) {
        resultContainer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      
      if (resTotal) {
        let startTimestamp = null;
        const step = (timestamp) => {
          if (!startTimestamp) startTimestamp = timestamp;
          const progress = Math.min((timestamp - startTimestamp) / 1000, 1);
          resTotal.innerHTML = Math.floor(progress * data.predicted) + ' <span style="font-size: 1.5rem; color: var(--text-muted);">kWh / month</span>';
          if (progress < 1) window.requestAnimationFrame(step);
        };
        window.requestAnimationFrame(step);
      }
      
      if (resStatus) {
        if (data.predicted > data.previous * 1.1) {
          resStatus.innerHTML = '<i data-lucide="alert-triangle" size="16"></i> Higher than usual';
          resStatus.style.backgroundColor = 'rgba(239, 68, 68, 0.1)';
          resStatus.style.color = '#ef4444';
        } else if (data.predicted < data.previous * 0.9) {
          resStatus.innerHTML = '<i data-lucide="check-circle" size="16"></i> Lower than usual';
          resStatus.style.backgroundColor = 'rgba(16, 185, 129, 0.1)';
          resStatus.style.color = 'var(--emerald)';
        } else {
          resStatus.innerHTML = '<i data-lucide="minus" size="16"></i> Within your usual range';
          resStatus.style.backgroundColor = 'rgba(148, 163, 184, 0.1)';
          resStatus.style.color = 'var(--soft-gray)';
        }
      }
      
      if (resFactor) resFactor.textContent = data.mainFactor;
      if (resSaving) resSaving.textContent = `${data.factorSaving} kWh/month`;
      
      if (resInsight) {
        if (data.mainFactor === 'AC Usage') {
          resInsight.textContent = "Your AC usage is currently the biggest factor affecting your estimated consumption. Reducing it slightly can have a major impact.";
        } else if (data.mainFactor === 'Appliance Usage') {
          resInsight.textContent = "Your selected appliances are contributing significantly to your estimated consumption. Turning off standby devices helps.";
        } else {
          resInsight.textContent = "Your current energy pattern looks relatively balanced. Small behavioral changes can still yield savings.";
        }
      }
      
      updateCharts(data.previous, data.predicted);
      updateWhatIf(data.predicted);
      calculateEnergyScore(data.predicted, data.previous, data.acHours);
      generateRecommendations(data);
      generateAlerts(data);
      
      btnPredict.innerHTML = '<i data-lucide="zap"></i> Predict My Consumption';
      try { lucide.createIcons(); } catch(e) {}
      
    }, 800);
  });
}

// Initial Population for Dynamic content
generateRecommendations({ hasAC: true, acHours: 9, activeAppliances: 4 });
generateAlerts({ predicted: 395, previous: 340 });

// ==========================================
// RECOMMENDATIONS & ALERTS
// ==========================================
function generateRecommendations(data) {
  const container = document.getElementById('recommendationsContainer');
  if (!container) return;
  
  let html = '';
  
  if (data.hasAC && data.acHours > 4) {
    const temp = inpTemp ? parseInt(inpTemp.value) : 36;
    const savingEst = Math.round((2 * 30) + Math.max(0, temp - 25) * 2);
    html += `
      <div class="rec-card">
        <div>
          <h4 style="margin-bottom: 0.25rem;">Reduce AC Usage</h4>
          <p class="text-muted" style="font-size: 0.875rem;">Reducing AC usage by 1 hour/day could lower your estimated consumption by ~${savingEst} kWh.</p>
        </div>
        <button class="btn btn-secondary" style="padding: 0.5rem 1rem; font-size: 0.875rem;" onclick="document.getElementById('simAC').value = Math.max(0, parseInt(document.getElementById('simAC').value) - 1); document.getElementById('simAC').dispatchEvent(new Event('input')); document.getElementById('what-if').scrollIntoView({behavior:'smooth'});">Try Simulation</button>
      </div>
    `;
  }
  
  if (data.activeAppliances >= 3) {
    html += `
      <div class="rec-card">
        <div>
          <h4 style="margin-bottom: 0.25rem;">Reduce Standby Usage</h4>
          <p class="text-muted" style="font-size: 0.875rem;">Avoid leaving unused devices powered on. Unplugging them could save 10-15 kWh monthly.</p>
        </div>
        <button class="btn btn-secondary" style="padding: 0.5rem 1rem; font-size: 0.875rem;">Learn More</button>
      </div>
    `;
  }
  
  html += `
    <div class="rec-card">
      <div>
        <h4 style="margin-bottom: 0.25rem;">Optimize Lighting</h4>
        <p class="text-muted" style="font-size: 0.875rem;">Turn off lights in unused rooms or switch to LED to improve efficiency.</p>
      </div>
      <button class="btn btn-secondary" style="padding: 0.5rem 1rem; font-size: 0.875rem;">Learn More</button>
    </div>
  `;
  
  container.innerHTML = html;
}

function generateAlerts(data) {
  const container = document.getElementById('alertsContainer');
  if (!container) return;
  
  let html = '';
  
  if (data.predicted > data.previous * 1.1) {
    html += `
      <div class="alert alert-warning" style="display: flex;">
        <i data-lucide="alert-triangle"></i>
        <div>
          <h4>High Consumption</h4>
          <p>Your predicted monthly consumption is higher than your previous usage.</p>
        </div>
      </div>
    `;
  } else if (data.predicted > data.previous) {
    html += `
      <div class="alert" style="display: flex; background: rgba(34, 211, 238, 0.1); color: var(--electric-cyan);">
        <i data-lucide="activity"></i>
        <div>
          <h4>Unusual Pattern</h4>
          <p>Your current usage is above your normal pattern.</p>
        </div>
      </div>
    `;
  } else {
    html += `
      <div class="alert" style="display: flex; background: rgba(16, 185, 129, 0.1); color: var(--emerald);">
        <i data-lucide="target"></i>
        <div>
          <h4>Goal Progress</h4>
          <p>You're getting closer to your energy-saving goal.</p>
        </div>
      </div>
    `;
  }
  
  container.innerHTML = html;
  try { lucide.createIcons(); } catch(e) {}
}

// ==========================================
// ENERGY SCORE & SAVING GOAL
// ==========================================
function calculateEnergyScore(predicted, previous, acHours) {
  let score = 85; 
  if (predicted > previous) {
    score -= Math.min(20, ((predicted - previous) / previous) * 100);
  } else {
    score += Math.min(10, ((previous - predicted) / previous) * 100);
  }
  if (acHours > 8) score -= (acHours - 8) * 1.5;
  score = Math.max(0, Math.min(100, Math.round(score)));
  
  const goalScore = document.getElementById('goalScore');
  if (goalScore) animateSimpleNumber(goalScore, parseInt(goalScore.textContent) || 0, score, 1000);
  
  const mktScore = document.getElementById('marketingScoreVal');
  if (mktScore) {
    mktScore.innerHTML = `${score} <span style="font-size: 2rem; color: var(--soft-gray);">/ 100</span>`;
  }
  
  const goalLabel = document.getElementById('goalLabel');
  if (goalLabel) {
    if (score >= 80) {
      goalLabel.textContent = "Excellent";
      goalLabel.style.color = 'var(--emerald)';
    } else if (score >= 60) {
      goalLabel.textContent = "Good";
      goalLabel.style.color = 'var(--bright-green)';
    } else if (score >= 40) {
      goalLabel.textContent = "Needs Improvement";
      goalLabel.style.color = 'var(--text-main)';
    } else {
      goalLabel.textContent = "Poor";
      goalLabel.style.color = '#ef4444';
    }
  }
}

const btnStartGoal = document.getElementById('btnStartGoal');
if (btnStartGoal) {
  btnStartGoal.addEventListener('click', () => {
    const progressBar = document.getElementById('savingProgressBar');
    if (progressBar) {
      progressBar.style.width = '0%';
      setTimeout(() => { progressBar.style.width = '60%'; }, 100);
    }
    showToast('Saving goal created successfully! <i data-lucide="target" size="18"></i>');
    try { localStorage.setItem('ecowatt-goal', 'active'); } catch(e) {}
  });
}

function showToast(message) {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = message;
  container.appendChild(toast);
  try { lucide.createIcons({root: toast}); } catch(e) {}
  
  setTimeout(() => toast.classList.add('show'), 10);
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// Marketing Share Score
const btnShareScore = document.getElementById('btnShareScore');
if (btnShareScore) {
  btnShareScore.addEventListener('click', () => {
    const scoreVal = document.getElementById('goalScore') ? document.getElementById('goalScore').textContent : "67";
    const scoreText = "My EcoWatt Score is " + scoreVal + "/100! #KnowYourWatt";
    if (navigator.share) {
      navigator.share({
        title: 'EcoWatt Energy Score',
        text: scoreText,
        url: window.location.href
      }).catch(e => console.warn('Share rejected:', e));
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(scoreText).then(() => {
        showToast('Score copied! <i data-lucide="check" size="18"></i>');
      });
    } else {
      showToast('Sharing not supported on this browser.');
    }
  });
}

// ==========================================
// CHARTS (Chart.js)
// ==========================================

let heroChartInst, trendChartInst, breakdownChartInst;
const chartColors = {
  emerald: '#10B981',
  brightGreen: '#34D399',
  cyan: '#22D3EE',
  gridDark: 'rgba(255, 255, 255, 0.1)',
  gridLight: 'rgba(0, 0, 0, 0.05)',
  textDark: '#94A3B8',
  textLight: '#475569'
};

function getChartThemeColors() {
  const isDark = htmlEl.getAttribute('data-theme') === 'dark';
  return {
    grid: isDark ? chartColors.gridDark : chartColors.gridLight,
    text: isDark ? chartColors.textDark : chartColors.textLight
  };
}

function initCharts() {
  try {
    const theme = getChartThemeColors();
    
    const ctxHero = document.getElementById('heroChart');
    if (ctxHero) {
      heroChartInst = new Chart(ctxHero.getContext('2d'), {
        type: 'line',
        data: {
          labels: ['M1', 'M2', 'M3', 'M4', 'M5', 'M6'],
          datasets: [{
            label: 'Usage',
            data: [320, 310, 330, 340, 360, 395],
            borderColor: chartColors.emerald,
            borderWidth: 2,
            tension: 0.4,
            pointRadius: 0,
            fill: true,
            backgroundColor: 'rgba(16, 185, 129, 0.1)'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: { enabled: false } },
          scales: { x: { display: false }, y: { display: false } }
        }
      });
    }

    const ctxTrend = document.getElementById('trendChart');
    if (ctxTrend) {
      trendChartInst = new Chart(ctxTrend.getContext('2d'), {
        type: 'line',
        data: {
          labels: ['Previous', 'Current', 'Predicted'],
          datasets: [{
            label: 'kWh',
            data: [340, 365, 395],
            borderColor: chartColors.emerald,
            backgroundColor: 'rgba(16, 185, 129, 0.1)',
            borderWidth: 3,
            pointBackgroundColor: chartColors.cyan,
            pointBorderColor: '#fff',
            pointRadius: 6,
            fill: true,
            tension: 0.3
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { grid: { color: theme.grid }, ticks: { color: theme.text } },
            y: { grid: { color: theme.grid }, ticks: { color: theme.text } }
          }
        }
      });
    }

    const ctxBreakdown = document.getElementById('breakdownChart');
    if (ctxBreakdown) {
      breakdownChartInst = new Chart(ctxBreakdown.getContext('2d'), {
        type: 'doughnut',
        data: {
          labels: ['AC', 'Refrigerator', 'Lighting', 'TV', 'Other'],
          datasets: [{
            data: currentBreakdown,
            backgroundColor: [chartColors.emerald, chartColors.brightGreen, chartColors.cyan, '#64748B', '#334155'],
            borderWidth: 0,
            hoverOffset: 4
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '75%',
          plugins: {
            legend: {
              position: 'right',
              labels: { color: theme.text, padding: 20, font: { family: 'Manrope' } }
            }
          }
        }
      });
    }
  } catch (e) {
    console.warn("Chart.js initialization failed:", e);
  }
}

function updateCharts(previous, predicted) {
  if (trendChartInst) {
    const current = Math.round((previous + predicted) / 2);
    trendChartInst.data.datasets[0].data = [previous, current, predicted];
    trendChartInst.update();
  }
  if (breakdownChartInst) {
    breakdownChartInst.data.datasets[0].data = currentBreakdown;
    breakdownChartInst.update();
  }
  if (heroChartInst) {
    const heroData = heroChartInst.data.datasets[0].data;
    heroData.shift();
    heroData.push(predicted);
    heroChartInst.update();
  }
}

function updateChartsTheme() {
  if (!trendChartInst || !breakdownChartInst) return;
  const theme = getChartThemeColors();
  trendChartInst.options.scales.x.grid.color = theme.grid;
  trendChartInst.options.scales.x.ticks.color = theme.text;
  trendChartInst.options.scales.y.grid.color = theme.grid;
  trendChartInst.options.scales.y.ticks.color = theme.text;
  trendChartInst.update();
  breakdownChartInst.options.plugins.legend.labels.color = theme.text;
  breakdownChartInst.update();
}

window.addEventListener('load', () => {
  setTimeout(initCharts, 500);
});

// ==========================================
// WHAT-IF SIMULATOR
// ==========================================
const simAC = document.getElementById('simAC');
const simACVal = document.getElementById('simACVal');
const simBefore = document.getElementById('simBefore');
const simAfter = document.getElementById('simAfter');
const simDiff = document.getElementById('simDiff');
const barCurrentVal = document.getElementById('barCurrentVal');
const barAfterVal = document.getElementById('barAfterVal');
const barAfterFill = document.getElementById('barAfterFill');

function updateWhatIf(basePredicted) {
  if (!simBefore) return;
  simBefore.textContent = basePredicted;
  simAfter.textContent = basePredicted;
  simDiff.textContent = '0 kWh';
  
  if (barCurrentVal) barCurrentVal.textContent = basePredicted;
  if (barAfterVal) barAfterVal.textContent = basePredicted;
  if (barAfterFill) barAfterFill.style.width = '100%';
  
  if (simAC && inpAC) {
    simAC.value = inpAC.value;
    if (simACVal) simACVal.textContent = `${simAC.value} hours/day`;
  }
}

function triggerWhatIfUpdate() {
  if (!simAC || !simBefore || currentPrediction === 0) return;
  const newHours = parseInt(simAC.value);
  if (simACVal) simACVal.textContent = `${newHours} hours/day`;
  
  const basePredicted = currentPrediction;
  const origHours = inpAC ? parseInt(inpAC.value) : 9;
  const temp = inpTemp ? parseInt(inpTemp.value) : 36;
  const tempFactor = Math.max(0, temp - 25) * 2;
  const costPerHour = (2 * 30) + tempFactor;
  
  const hourDiff = newHours - origHours;
  const kWhDiff = Math.round(hourDiff * costPerHour);
  const newPredicted = Math.max(0, basePredicted + kWhDiff);
  
  if (simAfter) simAfter.textContent = newPredicted;
  if (barAfterVal) barAfterVal.textContent = newPredicted;
  
  if (barAfterFill) {
    const ratio = Math.max(5, Math.min(100, (newPredicted / Math.max(basePredicted, 1)) * 100));
    barAfterFill.style.width = `${ratio}%`;
  }
  
  if (simDiff) {
    if (kWhDiff < 0) {
      simDiff.textContent = `${kWhDiff} kWh`;
      simDiff.style.color = 'var(--bright-green)';
    } else if (kWhDiff > 0) {
      simDiff.textContent = `+${kWhDiff} kWh`;
      simDiff.style.color = '#ef4444';
    } else {
      simDiff.textContent = '0 kWh';
      simDiff.style.color = 'var(--text-main)';
    }
  }
}

if (simAC) {
  simAC.addEventListener('input', triggerWhatIfUpdate);
}

// ==========================================
// SCROLL ANIMATION (IMAGE SEQUENCE)
// ==========================================
const scrollCanvas = document.getElementById("scrollCanvas");
if (scrollCanvas) {
  const ctx = scrollCanvas.getContext("2d");
  const frameCount = 50;
  const currentFrame = index => `assets/images/ezgif-frame-${index.toString().padStart(3, '0')}.png`;
  const images = [];
  
  for (let i = 1; i <= frameCount; i++) {
    const img = new Image();
    img.src = currentFrame(i);
    img.onload = () => {
      if (i === 1) {
        scrollCanvas.width = img.width;
        scrollCanvas.height = img.height;
        ctx.drawImage(img, 0, 0);
      }
    };
    images.push(img);
  }
  
  window.addEventListener('scroll', () => {
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
    const scrollHeight = Math.max(
      document.body.scrollHeight, document.documentElement.scrollHeight,
      document.body.offsetHeight, document.documentElement.offsetHeight,
      document.body.clientHeight, document.documentElement.clientHeight
    );
    const maxScrollTop = scrollHeight - window.innerHeight;
    if (maxScrollTop <= 0) return;
    
    const scrollFraction = Math.max(0, Math.min(1, scrollTop / maxScrollTop));
    const frameIndex = Math.min(frameCount - 1, Math.floor(scrollFraction * frameCount));
    
    if (images[frameIndex] && images[frameIndex].complete) {
      requestAnimationFrame(() => {
        if(scrollCanvas.width !== images[frameIndex].width && images[frameIndex].width > 0) {
           scrollCanvas.width = images[frameIndex].width;
           scrollCanvas.height = images[frameIndex].height;
        }
        ctx.drawImage(images[frameIndex], 0, 0);
      });
    }
  });
}
