import './style.css';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
} from 'firebase/auth';
import { auth } from './firebase';

// ページの切り替え処理（サインイン↔︎サインアップ）
const containerSignIn = document.getElementById('container-sign-in');
const containerSignUp = document.getElementById('container-sign-up');

const changeToSignIn = document.getElementById('change-to-sign-in');
const changeToSignUp = document.getElementById('change-to-sign-up');

changeToSignUp.onclick = () => {
  containerSignIn.classList.add('hidden');
  containerSignUp.classList.remove('hidden');
};

changeToSignIn.onclick = () => {
  containerSignUp.classList.add('hidden');
  containerSignIn.classList.remove('hidden');
};

// サインイン処理
const formSignIn = document.getElementById('form-sign-in');

formSignIn.onsubmit = (event) => {
  event.preventDefault();

  const formData = new FormData(event.currentTarget);
  const email = formData.get('email');
  const password = formData.get('password');

  // console.log(email, password);

  signInWithEmailAndPassword(auth, email, password)
    .then(() => {
      console.log('サインイン成功');
      window.location.assign('todo.html');
    })
    .catch((error) => {
      console.log('サインインエラー', error.code);
      window.alert(
        'サインインに失敗しました。\nメールアドレスまたはパスワードを確認してください。',
      );
    });
};

// サインアップ処理
const formSignUp = document.getElementById('form-sign-up');

formSignUp.onsubmit = (event) => {
  event.preventDefault();

  const formData = new FormData(event.currentTarget);
  const email = formData.get('email');
  const password = formData.get('password');

  createUserWithEmailAndPassword(auth, email, password)
    .then(() => {
      console.log('サインアップ成功');
      window.alert('アカウントが作成されました。\nサインインが可能です。');

      // サインイン画面に戻す
      containerSignUp.classList.add('hidden');
      containerSignIn.classList.remove('hidden');
    })
    .catch((error) => {
      console.log('サインアップエラー', error.code);
      window.alert('エラーが発生しました。');
    });
};
