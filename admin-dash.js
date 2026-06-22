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
const taskForm = document.getElementById('taskForm');
const logoutBtn = document.getElementById('logoutBtn');
const pendingBadge = document.getElementById('pendingBadge');
const adminTasksList = document.getElementById('adminTasksList');
const resetWeeklyBtn = document.getElementById('resetWeeklyBtn'); // Added for Weekly Reset

// --- AUTH CHECK & CORE LOADING ---
auth.onAuthStateChanged((user) => {
    if (user) {
        console.log("Admin Logged In:", user.email);

        // Dono live functions load ho rahe hain bina rukawat ke
        trackPendingSubmissions();
        fetchAdminLiveTasks();
    } else {
        window.location.href = "auth.html";
    }
});

// --- TASK CREATION LOGIC ---
if (taskForm) {
    taskForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const title = document.getElementById('taskTitle').value;
        const desc = document.getElementById('taskDesc').value;
        const xp = parseInt(document.getElementById('taskXp').value);

        db.collection("tasks").add({
            title: title,
            desc: desc,
            xp: xp,
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        })
            .then(() => {
                alert("🎯 Task Assigned Successfully to all Interns!");
                taskForm.reset();
            })
            .catch((err) => {
                alert("Error creating task: " + err.message);
            });
    });
}

// --- FETCH ACTIVE TASKS IN ADMIN (REALTIME) ---
function fetchAdminLiveTasks() {
    if (!adminTasksList) return;

    db.collection("tasks").orderBy("createdAt", "desc").onSnapshot((snapshot) => {
        adminTasksList.innerHTML = "";

        if (snapshot.empty) {
            adminTasksList.innerHTML = `<p class="text-xs text-slate-500">No active tasks assigned yet.</p>`;
            return;
        }

        snapshot.forEach((doc) => {
            const task = doc.data();
            const taskHTML = `
                <div class="bg-slate-900/40 p-4 rounded-xl border border-slate-800 flex justify-between items-start gap-4">
                    <div>
                        <h4 class="font-bold text-slate-200 text-sm">${task.title}</h4>
                        <p class="text-slate-400 text-xs mt-1">${task.desc}</p>
                    </div>
                    <span class="bg-emerald-500/10 text-emerald-400 text-[11px] font-bold px-2 py-0.5 rounded border border-emerald-500/20 whitespace-nowrap">
                        +${task.xp} XP
                    </span>
                </div>
            `;
            adminTasksList.innerHTML += taskHTML;
        });
    }, (error) => {
        console.error("Error loading tasks for admin:", error);
    });
}

// --- LIVE PENDING SUBMISSIONS COUNTER ---
function trackPendingSubmissions() {
    if (!pendingBadge) return;

    db.collection("submissions")
        .where("status", "==", "pending")
        .onSnapshot((snapshot) => {
            const count = snapshot.size;

            if (count > 0) {
                pendingBadge.innerText = count;
                pendingBadge.classList.remove('hidden');
            } else {
                pendingBadge.classList.add('hidden');
            }
        }, (error) => {
            console.error("Error counting pending tasks: ", error);
        });
}

// --- WEEKLY LEADERBOARD RESET LOGIC ---
if (resetWeeklyBtn) {
    resetWeeklyBtn.addEventListener('click', () => {
        if (confirm("🚨 Kya aap sach me naye hafte ke liye weekly leaderboard reset karna chahte hain? Sabhi students ka weekly score 0 ho jayega!")) {
            
            // Sabhi students ko fetch karte hain jinka role 'student' hai
            db.collection("users").where("role", "==", "student").get()
            .then((snapshot) => {
                if (snapshot.empty) {
                    alert("No students found to reset.");
                    return;
                }

                // Batch use karenge taaki sab ek sath update ho jaye safely
                let batch = db.batch();
                
                snapshot.forEach((doc) => {
                    const userRef = db.collection("users").doc(doc.id);
                    batch.update(userRef, { weeklyXp: 0 }); // Weekly XP zero ho raha hai
                });

                return batch.commit();
            })
            .then(() => {
                alert("⚡ Weekly Leaderboard successfully reset to 0! Naya hafta shuru! 🎉");
            })
            .catch((error) => {
                console.error("Error resetting weekly XP:", error);
                alert("Reset failed: " + error.message);
            });
        }
    });
}

// --- LOGOUT ---
if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
        auth.signOut().then(() => { window.location.href = "auth.html"; });
    });
}