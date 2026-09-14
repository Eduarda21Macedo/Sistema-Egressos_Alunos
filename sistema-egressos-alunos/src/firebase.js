import { initializeApp} from 'firebase/app';
import { getFirestore } from 'firebase/firestore';


// Import the functions you need from the SDKs you need
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyC1-RGwrJz5COZsBWasnbnqJNNS6Z5GzJM",
  authDomain: "tcc-cadastro-alunos-egressos.firebaseapp.com",
  projectId: "tcc-cadastro-alunos-egressos",
  storageBucket: "tcc-cadastro-alunos-egressos.firebasestorage.app",
  messagingSenderId: "722920365511",
  appId: "1:722920365511:web:7d53e7fcc52e986c710de2"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

export { db };