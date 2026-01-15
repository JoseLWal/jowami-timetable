const DATA_PATH = './data/';
const SCHEDULE_PATH = './data/schedules/';
const DAYS = ['day1', 'day2', 'day3', 'day4', 'day5'];
const CLASSES = ['g4', 'g5', 'g6', 'g7', 'g8', 'g9'];
const PERIODS = ['pd1', 'pd2', 'pd3', 'pd4', 'pd5', 'pd6'];
const BREAK = 'break';

const loadJSON = async (file) => fetch(file).then(res => res.json());

const injectPrintHeader = (containerId, titleText, orientation) => {
  const container = document.getElementById(containerId);
  const wrapper = document.createElement('div');
  wrapper.className = 'print-title';
  wrapper.style.display = 'flex';
  wrapper.style.justifyContent = 'space-between';
  wrapper.style.alignItems = 'center';

  const title = document.createElement('h2');
  title.textContent = titleText;

  const button = document.createElement('button');
  button.className = 'print-button';
  button.textContent = 'Print';
  button.setAttribute('data-print-id', containerId);
  button.setAttribute('data-orientation', orientation);

  wrapper.appendChild(title);
  wrapper.appendChild(button);
  container.appendChild(wrapper);
};

const getTeacher = (subject, grade, assignments) => assignments[subject]?.[grade] || '';
const getColor = (teacher, teachers) => teachers[teacher] || '#000';

const renderCell = (subjectKey, grade, subjects, assignments, teachers) => {
  if (!subjectKey || subjectKey === BREAK) return '';
  const subject = subjects[subjectKey] || subjectKey;
  const teacher = getTeacher(subjectKey, grade, assignments);
  const color = getColor(teacher, teachers);
  return `<span class="subject" style="color:${color}">${subject}</span><br><small class="teacher">${teacher}</small>`;
};

const renderPeriodHeader = (p, periods) => {
  const period = periods[p];
  if (!period) return `<th>${p}</th>`;
  return `<th><span class="period-label">${period.label}</span><br><span class="period-time">${period.time}</span></th>`;
};

const renderDailySchedule = (container, days, periods, classes, schedules, subjects, assignments, teachers, pageBreakInterval) => {
  DAYS.forEach((day, index) => {
    const label = days[day];
    let html = `<h3 class="timetable-header">${label}</h3><table><tr><th>Class</th>`;
    PERIODS.forEach((p, i) => {
      html += renderPeriodHeader(p, periods);
      if (i === 2 && periods[BREAK]) {
        html += `<th rowspan="${CLASSES.length + 1}" class="merged-break">${periods[BREAK].label} (${periods[BREAK].time})</th>`;
      }
    });
    html += '</tr>';
    CLASSES.forEach(grade => {
      html += `<tr><td class="rotated">${classes[grade]}</td>`;
      PERIODS.forEach(p => {
        html += `<td>${renderCell(schedules[day][grade][p], grade, subjects, assignments, teachers)}</td>`;
      });
      html += '</tr>';
    });
    html += '</table>';

    const blockClass = (index + 1) % pageBreakInterval === 0 ? 'print-block page-break' : 'print-block';
    container.innerHTML += `<div class="${blockClass}">${html}</div>`;
  });
};

const renderClassSchedule = (container, days, periods, classes, schedules, subjects, assignments, teachers, pageBreakInterval) => {
  CLASSES.forEach((grade, index) => {
    let html = `<h3 class="timetable-header">${classes[grade]}</h3><table><tr><th>Day</th>`;
    PERIODS.forEach((p, i) => {
      html += renderPeriodHeader(p, periods);
      if (i === 2 && periods[BREAK]) {
        html += `<th rowspan="${DAYS.length + 1}" class="merged-break">${periods[BREAK].label} (${periods[BREAK].time})</th>`;
      }
    });
    html += '</tr>';
    DAYS.forEach(day => {
      html += `<tr><td class="rotated">${days[day]}</td>`;
      PERIODS.forEach(p => {
        html += `<td>${renderCell(schedules[day][grade][p], grade, subjects, assignments, teachers)}</td>`;
      });
      html += '</tr>';
    });
    html += '</table>';

    const blockClass = (index + 1) % pageBreakInterval === 0 ? 'print-block page-break' : 'print-block';
    container.innerHTML += `<div class="${blockClass}">${html}</div>`;
  });
};

const renderTeacherSchedule = (container, days, periods, classes, schedules, subjects, assignments, teachers) => {
  Object.keys(teachers).forEach(teacher => {
    let html = `<h3 class="timetable-header">${teacher}</h3><table><tr><th>Day</th><th>Period</th><th>Class</th><th>Subject</th></tr>`;
    DAYS.forEach(day => {
      let dayRows = '';
      PERIODS.forEach((p, i) => {
        const period = periods[p];
        const label = period?.label || p;
        const time = period?.time || '';

        const assignmentsForPeriod = [];

        for (const grade of CLASSES) {
          const subjectKey = schedules[day][grade][p];
          const assigned = getTeacher(subjectKey, grade, assignments);
          if (assigned === teacher) {
            assignmentsForPeriod.push({
              grade,
              subject: subjects[subjectKey] || subjectKey
            });
          }
        }

        const classCell = assignmentsForPeriod.length > 0
          ? assignmentsForPeriod.map(entry => classes[entry.grade]).join('<br>')
          : '-';

        const subjectCell = assignmentsForPeriod.length > 0
          ? assignmentsForPeriod.map(entry => `<span style="color:${getColor(teacher, teachers)}">${entry.subject}</span>`).join('<br>')
          : '-';

        dayRows += `<tr>${i === 0 ? `<td rowspan="${PERIODS.length + 1}">${days[day]}</td>` : ''}<td>${label} <small>(${time})</small></td><td>${classCell}</td><td>${subjectCell}</td></tr>`;

        if (i === 2 && periods[BREAK]) {
          dayRows += `<tr><td colspan="3" class="break-cell">${periods[BREAK].label} (${periods[BREAK].time})</td></tr>`;
        }
      });
      html += dayRows;
    });
    html += '</table>';
    container.innerHTML += `<div class="print-block page-break">${html}</div>`;
  });
};

(async () => {
  const [days, periods, subjects, teachers, classes, assignments] = await Promise.all([
    loadJSON(`${DATA_PATH}days.json`),
    loadJSON(`${DATA_PATH}periods.json`),
    loadJSON(`${DATA_PATH}subjects.json`),
    loadJSON(`${DATA_PATH}teachers.json`),
    loadJSON(`${DATA_PATH}classes.json`),
    loadJSON(`${DATA_PATH}assignments.json`)
  ]);

  const schedules = {};
  for (const day of DAYS) {
    schedules[day] = await loadJSON(`${SCHEDULE_PATH}${day}.json`);
  }

  injectPrintHeader('daily', 'Daily Schedule', 'portrait');
  injectPrintHeader('classwise', 'Class Schedule', 'portrait');
  injectPrintHeader('teacherwise', 'Teacher Schedule', 'portrait');

  renderDailySchedule(
    document.getElementById('daily'),
    days, periods, classes, schedules, subjects, assignments, teachers,
    2 // page break every 2 tables
  );

  renderClassSchedule(
    document.getElementById('classwise'),
    days, periods, classes, schedules, subjects, assignments, teachers,
    2 // page break every 2 tables
  );

  renderTeacherSchedule(
    document.getElementById('teacherwise'),
    days, periods, classes, schedules, subjects, assignments, teachers
    // page break after every table
  );
})();
