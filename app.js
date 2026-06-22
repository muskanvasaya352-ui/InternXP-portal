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

// --- SECRET ADMIN KEY (Sir ko register karte waqt ye daalna hoga) ---
const ACTUAL_ADMIN_SECRET_KEY = "XPMASTER2026"; 

// --- DOM ELEMENTS ---
const studentTab = document.getElementById('studentTab');
const adminTab = document.getElementById('adminTab');
const formTitle = document.getElementById('formTitle');
const nameField = document.getElementById('nameField');
const adminKeyField = document.getElementById('adminKeyField');
const toggleAuthMode = document.getElementById('toggleAuthMode');
const submitBtn = document.getElementById('submitBtn');
const authForm = document.getElementById('authForm');

// --- APP STATE ---
let currentRole = 'student'; 
let isLoginMode = true;      

// --- TAB SWITCH LOGIC ---
studentTab.addEventListener('click', () => {
    currentRole = 'student';
    studentTab.className = "w-1/2 py-2 text-xs font-bold uppercase tracking-wider rounded-lg bg-emerald-500 text-slate-950 shadow transition-all duration-200";
    adminTab.className = "w-1/2 py-2 text-xs font-bold uppercase tracking-wider rounded-lg text-slate-400 hover:text-slate-200 transition-all duration-200";
    adminKeyField.classList.add('hidden');
    updateFormUI();
});

adminTab.addEventListener('click', () => {
    currentRole = 'admin';
    adminTab.className = "w-1/2 py-2 text-xs font-bold uppercase tracking-wider rounded-lg bg-emerald-500 text-slate-950 shadow transition-all duration-200";
    studentTab.className = "w-1/2 py-2 text-xs font-bold uppercase tracking-wider rounded-lg text-slate-400 hover:text-slate-200 transition-all duration-200";
    updateFormUI();
});

// --- TOGGLE MODE ---
toggleAuthMode.addEventListener('click', () => {
    isLoginMode = !isLoginMode;
    updateFormUI();
});

function updateFormUI() {
    if (isLoginMode) {
        submitBtn.innerText = "Login";
        nameField.classList.add('hidden');
        adminKeyField.classList.add('hidden');
        toggleAuthMode.innerText = "Don't have an account? Register here";
        formTitle.innerText = currentRole === 'admin' ? "Admin Login" : "Student Login";
    } else {
        submitBtn.innerText = "Register Now";
        nameField.classList.remove('hidden');
        toggleAuthMode.innerText = "Already have an account? Login here";
        
        if (currentRole === 'admin') {
            formTitle.innerText = "Admin Registration";
            adminKeyField.classList.remove('hidden'); 
        } else {
            formTitle.innerText = "Student Registration";
            adminKeyField.classList.add('hidden');
        }
    }
}

// --- ACTUAL FIREBASE SIGNUP & LOGIN LOGIC ---
authForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const email = document.getElementById('userEmail').value;
    const password = document.getElementById('userPassword').value;
    const name = document.getElementById('userName').value;
    const enteredAdminKey = document.getElementById('adminSecretKey').value;

    if (!isLoginMode) {
        // --- SIGNUP LOGIC ---
        if (currentRole === 'admin' && enteredAdminKey !== ACTUAL_ADMIN_SECRET_KEY) {
            alert("❌ Invalid Admin Secret Key! You cannot register as an Admin.");
            return;
        }

        auth.createUserWithEmailAndPassword(email, password)
            .then((userCredential) => {
                const user = userCredential.user;
                return db.collection("users").doc(user.uid).set({
                    uid: user.uid,
                    name: name,
                    email: email,
                    role: currentRole, 
                    level: currentRole === 'student' ? 1 : 0,
                    xp: 0
                });
            })
            .then(() => {
                alert(`🎉 ${currentRole.toUpperCase()} Registration Successful!`);
                window.location.href = currentRole === 'admin' ? "admin.html" : "student.html";
            })
            .catch((error) => {
                alert("Error: " + error.message);
            });

    } else {
        // --- LOGIN LOGIC ---
        auth.signInWithEmailAndPassword(email, password)
            .then((userCredential) => {
                return db.collection("users").doc(userCredential.user.uid).get();
            })
            .then((doc) => {
                if (doc.exists && doc.data().role === currentRole) {
                    window.location.href = currentRole === 'admin' ? "admin.html" : "student.html";
                } else {
                    alert(`Access Denied: Account is not registered as an ${currentRole}.`);
                    auth.signOut();
                }
            })
            .catch((error) => {
                alert("Login Failed: " + error.message);
            });
    }
});