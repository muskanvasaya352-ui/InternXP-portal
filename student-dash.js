// --- FIREBASE CONFIGURATION ---
const firebaseConfig = {
  apiKey: "AIzaSyANKbtbdNYaB9xGIWle3MSQH5dhzAcUK-U",
  authDomain: "internxp-fe1f6.firebaseapp.com",
  projectId: "internxp-fe1f6",
  storageBucket: "internxp-fe1f6.firebasestorage.app",
  messagingSenderId: "39582404498",
  appId: "1:39582404498:web:436fadc483ddaabfbbbb4b"
};

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

// --- DOM ELEMENTS ---
const welcomeName = document.getElementById('welcomeName');
const displayLevel = document.getElementById('displayLevel');
const xpText = document.getElementById('xpText');
const xpProgressBar = document.getElementById('xpProgressBar');
const logoutBtn = document.getElementById('logoutBtn');
const certBtn = document.getElementById('certBtn');
const tasksList = document.getElementById('tasksList');
const leaderboardBody = document.getElementById('leaderboardBody');

// --- AUTH CHECK & USER DATA FETCH ---
auth.onAuthStateChanged((user) => {
    if (user) {
        db.collection("users").doc(user.uid).onSnapshot((doc) => {
            if (doc.exists) {
                const data = doc.data();
                updateDashboardUI(data);
            } else {
                welcomeName.innerText = "👋 Welcome, Intern";
            }
        });

        fetchLiveTasks();
        fetchLeaderboard();
    } else {
        window.location.href = "auth.html";
    }
});

// --- UI REFRESH FUNCTION ---
function updateDashboardUI(data) {
    welcomeName.innerText = `👋 Welcome, ${data.name || 'Intern'}`;
    
    // Overall XP and Level Show ho raha hai
    xpText.innerHTML = `${data.xp || 0} / 1000 XP <span class="text-teal-400 font-bold ml-2">(Weekly: ${data.weeklyXp || 0} XP)</span>`;
    
    let levelName = `Level ${data.level || 1}: Rookie`;
    if (data.level === 2) levelName = `Level ${data.level}: Builder`;
    if (data.level >= 3) levelName = `Level ${data.level}: Elite Developer`;
    displayLevel.innerText = levelName;

    let xpPercentage = ((data.xp || 0) / 1000) * 100;
    xpProgressBar.style.width = `${Math.min(xpPercentage, 100)}%`;

    if (data.level >= 3) {
        if (certBtn) {
            certBtn.removeAttribute('disabled');
            certBtn.innerText = "Claim Certificate 🎓";
            certBtn.className = "w-full bg-gradient-to-r from-emerald-400 to-teal-500 hover:from-emerald-500 hover:to-teal-600 text-slate-950 font-black py-3 rounded-xl text-xs uppercase tracking-wider cursor-pointer shadow-lg shadow-emerald-500/20 transition-all";
        }
    }
}

// --- LIVE WEEKLY LEADERBOARD FUNCTION (CLIENT-SIDE SORT FIX) ---
function fetchLeaderboard() {
    db.collection("users")
      .where("role", "==", "student")
      .onSnapshot((snapshot) => {
          leaderboardBody.innerHTML = "";
          if (snapshot.empty) {
              leaderboardBody.innerHTML = `<tr><td colspan="3" class="p-3 text-center text-slate-500 text-[11px]">No ranks yet.</td></tr>`;
              return;
          }

          // Saare students ko pehle array me le lete hain
          let studentsList = [];
          snapshot.forEach((doc) => {
              studentsList.push(doc.data());
          });

          // JavaScript sorting to bypass Firebase index requirements
          studentsList.sort((a, b) => (b.weeklyXp || 0) - (a.weeklyXp || 0));

          let position = 1;
          studentsList.forEach((uData) => {
              let posBadge = position;
              if (position === 1) posBadge = "🥇";
              if (position === 2) posBadge = "🥈";
              if (position === 3) posBadge = "🥉";

              const rowHTML = `
                <tr class="hover:bg-slate-900/40 transition-colors">
                    <td class="p-3 pl-4 font-black text-slate-400 text-center w-12">${posBadge}</td>
                    <td class="p-3 font-semibold text-slate-200 truncate max-w-[120px]">${uData.name || 'Anonymous'}</td>
                    <td class="p-3 text-right pr-4 text-emerald-400 font-bold text-[11px]">Wk: ${uData.weeklyXp || 0}xp <span class="text-slate-500 font-normal">(Lvl ${uData.level || 1})</span></td>
                </tr>
              `;
              leaderboardBody.innerHTML += rowHTML;
              position++;
          });
      }, (error) => {
          console.error("Leaderboard Error: ", error);
      });
}

// --- LIVE TASKS FETCH ---
function fetchLiveTasks() {
    if (!tasksList) return;
    db.collection("tasks").onSnapshot((snapshot) => {
        tasksList.innerHTML = ""; 
        if (snapshot.empty) {
            tasksList.innerHTML = `<p class="text-xs text-slate-500">No tasks assigned by mentor yet.</p>`;
            return;
        }
        snapshot.forEach((doc) => {
            const task = doc.data();
            const taskId = doc.id;

            const taskHTML = `
                <div class="bg-slate-900/40 p-5 rounded-xl border border-slate-800 hover:border-slate-700 transition-all mb-4">
                    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                        <h3 class="font-bold text-slate-200 text-base">${task.title}</h3>
                        <span class="bg-teal-500/10 text-teal-400 text-xs font-semibold px-2.5 py-1 rounded-md border border-teal-500/20 w-fit">
                            Max: +${task.xp} XP
                        </span>
                    </div>
                    <p class="text-slate-400 text-xs leading-relaxed mb-4">${task.desc}</p>
                    
                    <form onsubmit="submitTaskUrl(event, '${taskId}', '${task.title}', ${task.xp})" class="flex gap-3">
                        <input type="url" required placeholder="Paste your GitHub Link here" class="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-emerald-500/40 text-white placeholder-slate-600">
                        <button type="submit" class="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold px-4 py-2 rounded-lg text-xs tracking-wider uppercase transition-all whitespace-nowrap">
                            Submit for Review
                        </button>
                    </form>
                </div>
            `;
            tasksList.innerHTML += taskHTML;
        });
    });
}

// --- SUBMISSION LOGIC ---
window.submitTaskUrl = function(e, taskId, taskTitle, maxXp) {
    e.preventDefault();
    const githubUrl = e.target.querySelector('input').value;
    const user = auth.currentUser;

    if (user) {
        db.collection("users").doc(user.uid).get().then((userDoc) => {
            const studentName = userDoc.exists ? userDoc.data().name : "Anonymous Intern";

            db.collection("submissions").add({
                studentId: user.uid,
                studentName: studentName,
                taskId: taskId,
                taskTitle: taskTitle,
                githubUrl: githubUrl,
                maxXp: maxXp,
                status: "pending"
            })
            .then(() => {
                alert("🚀 Link sent to Mentor for review! XP will be awarded after approval.");
                e.target.reset();
            })
            .catch((error) => {
                alert("Error submitting task: " + error.message);
            });
        });
    }
};

// --- LOGOUT ---
if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
        auth.signOut().then(() => { window.location.href = "auth.html"; });
    });
}

// --- CERTIFICATE OPEN ---
if (certBtn) {
    certBtn.addEventListener('click', () => {
        window.open('certificate.html', '_blank');
    });
}
