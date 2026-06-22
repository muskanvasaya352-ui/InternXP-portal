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

const submissionsTableBody = document.getElementById('submissionsTableBody');
const logoutBtn = document.getElementById('logoutBtn');

// --- AUTH CHECK ---
auth.onAuthStateChanged((user) => {
    if (user) {
        loadPendingSubmissions();
    } else {
        window.location.href = "auth.html";
    }
});

// --- LOAD PENDING SUBMISSIONS (LIVE) ---
function loadPendingSubmissions() {
    if (!submissionsTableBody) return;
    db.collection("submissions")
      .where("status", "==", "pending")
      .onSnapshot((snapshot) => {
          submissionsTableBody.innerHTML = "";

          if (snapshot.empty) {
              submissionsTableBody.innerHTML = `<tr><td colspan="6" class="p-8 text-center text-slate-500 text-sm">🎉 No pending submissions! All caught up.</td></tr>`;
              return;
          }

          snapshot.forEach((doc) => {
              const sub = doc.data();
              const subId = doc.id;

              const rowHTML = `
                <tr class="hover:bg-slate-900/40 transition-colors">
                    <td class="p-4 pl-6 font-semibold text-slate-200">${sub.studentName}</td>
                    <td class="p-4 text-slate-300 font-medium">${sub.taskTitle}</td>
                    <td class="p-4 text-teal-400 font-bold">+${sub.maxXp} XP</td>
                    <td class="p-4">
                        <a href="${sub.githubUrl}" target="_blank" class="text-indigo-400 hover:text-indigo-300 underline font-medium transition-all">
                            View GitHub Code 🔗
                        </a>
                    </td>
                    <td class="p-4">
                        <div class="flex items-center gap-2">
                            <input type="number" id="xpInput-${subId}" min="1" max="${sub.maxXp}" value="${sub.maxXp}" 
                                class="w-20 bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-center text-xs text-emerald-400 font-bold focus:outline-none focus:border-emerald-500/40">
                            <span class="text-[10px] text-slate-500">/ ${sub.maxXp}</span>
                        </div>
                    </td>
                    <td class="p-4 text-center pr-6">
                        <button onclick="approveSubmission('${subId}', '${sub.studentId}')" 
                            class="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold px-3 py-1.5 rounded-lg text-xs uppercase tracking-wider transition-all">
                            Approve
                        </button>
                    </td>
                </tr>
              `;
              submissionsTableBody.innerHTML += rowHTML;
          });
      }, (error) => {
          console.error("Error loading submissions: ", error);
      });
}

// --- APPROVAL & CUSTOM GRADED XP LOGIC WITH WEEKLY TRACKING ---
window.approveSubmission = function(subId, studentId) {
    const xpAwarded = parseInt(document.getElementById(`xpInput-${subId}`).value);

    if (isNaN(xpAwarded) || xpAwarded <= 0) {
        alert("⚠️ Please enter a valid XP amount!");
        return;
    }

    const studentRef = db.collection("users").doc(studentId);
    const submissionRef = db.collection("submissions").doc(subId);

    db.runTransaction((transaction) => {
        return transaction.get(studentRef).then((studentDoc) => {
            if (!studentDoc.exists) {
                throw "Student profile does not exist!";
            }

            const currentData = studentDoc.data();
            let currentXp = currentData.xp || 0;
            let currentLevel = currentData.level || 1;
            let currentWeeklyXp = currentData.weeklyXp || 0; // Weekly tracker initial values handle karega

            // Naya Score Calculations
            let newXp = currentXp + xpAwarded;
            let newWeeklyXp = currentWeeklyXp + xpAwarded; // Weekly counter updates here!

            // Automatic Level Up logic
            if (newXp >= 1000) {
                newXp = newXp - 1000;
                currentLevel += 1;
            }

            // Student update with main & weekly counters
            transaction.update(studentRef, {
                xp: newXp,
                level: currentLevel,
                weeklyXp: newWeeklyXp
            });

            // Submission to approved status conversion
            transaction.update(submissionRef, {
                status: "approved",
                xpAwarded: xpAwarded
            });
        });
    })
    .then(() => {
        alert(`🎯 Approved! Successfully awarded ${xpAwarded} XP to both Overall and Weekly score.`);
    })
    .catch((error) => {
        console.error("Transaction failed: ", error);
        alert("Approval failed: " + error);
    });
};

// --- LOGOUT ---
if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
        auth.signOut().then(() => { window.location.href = "auth.html"; });
    });
}