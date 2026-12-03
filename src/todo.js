// 初期設定
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  addDoc,
  collection,
  getDocs,
  query,
  orderBy,
  deleteDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db } from './firebase.js';

// サインインしているユーザー情報の表示・サインアウトボタンの取得
const userEmail = document.querySelector('#user-email');
const signOutButton = document.querySelector('#sign-out-button');

// 絞り込みボタンの取得
const filterAllButton = document.querySelector('#filter-all');
const filterIncompleteButton = document.querySelector('#filter-incomplete');
const filterCompletedButton = document.querySelector('#filter-completed');

let itemsCollectionRef = null;
const itemList = document.querySelector('#todo-list');
let currentFilter = 'all';

// サインイン有無のチェック・ユーザーごとの情報表示
onAuthStateChanged(auth, (user) => {
  if (user) {
    // メールアドレスを表示
    userEmail.textContent = user.email;

    // サインインしたユーザーごとの保存先（todo → ユーザーID → items）を設定
    itemsCollectionRef = collection(db, 'todo', user.uid, 'items');

    // 作成日時順の並べ替え処理
    getItems(query(itemsCollectionRef, orderBy('time', 'desc')));
  } else {
    // サインインしていない場合はサインインページへ戻す
    window.location.assign('index.html');
  }
});

// サインアウト処理
signOutButton.onclick = async () => {
  try {
    await signOut(auth);
    window.location.assign('index.html');
  } catch (error) {
    console.log('【エラー】サインアウト失敗：', error);
  }
};

// ToDoの一覧表示・更新・削除処理
async function getItems(q) {
  const itemsQuerySnapshot = await getDocs(q);

  // 残存データの削除
  while (itemList.childElementCount > 0) {
    itemList.firstElementChild.remove();
  }

  for (const itemDocSnapshot of itemsQuerySnapshot.docs) {
    const item = itemDocSnapshot.data();

    // Todoを格納するdiv要素の作成
    const divItem = document.createElement('div');

    // チェックボックスの作成・更新処理
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = item.checked;

    // チェック状態が変更されたとき、データベースを更新する
    checkbox.onchange = async () => {
      await updateDoc(itemDocSnapshot.ref, {
        checked: checkbox.checked,
      });
      console.log('【更新】チェック状態：', checkbox.checked);

      // 「未完了」の絞り込み表示中にチェックが入った場合は一覧から消す
      if (currentFilter === 'incomplete' && checkbox.checked === true) {
        divItem.remove();

        // 「完了」の絞り込み表示中にチェックが外れた場合は一覧から消す
      } else if (currentFilter === 'completed' && checkbox.checked === false) {
        divItem.remove();
      }
    };

    // タイトル入力欄の作成・更新処理
    const titleInput = document.createElement('input');
    titleInput.type = 'text';
    titleInput.value = item.title;

    // タイトルが変更されたとき、データベースを更新する
    titleInput.onchange = async () => {
      // 更新されたタイトルが空文字の場合は変更せず元に戻す
      if (titleInput.value.trim() === '') {
        titleInput.value = item.title;
        return;
      }

      await updateDoc(itemDocSnapshot.ref, {
        title: titleInput.value,
      });

      item.title = titleInput.value; // 削除確認ダイアログに表示するデータも最新に
      console.log('【更新】タイトル：', titleInput.value);
    };

    // 削除ボタンの作成・削除処理
    const deleteButton = document.createElement('button');
    deleteButton.textContent = '×';

    deleteButton.onclick = async () => {
      if (window.confirm(`「 ${item.title} 」を削除します`)) {
        await deleteDoc(itemDocSnapshot.ref);
        divItem.remove();
        window.alert('削除しました');
        console.log('【削除】「', item.title, '」');
      }
    };

    // html要素の表示
    divItem.appendChild(checkbox);
    divItem.appendChild(titleInput);
    divItem.appendChild(deleteButton);
    itemList.appendChild(divItem);
  }
}

// 表示切り替えボタン（全て・未完了・完了）の処理
// 全て
filterAllButton.onclick = () => {
  currentFilter = 'all';
  console.log('【フィルター】', currentFilter);

  // 選択しているフィルターボタンの色を替える
  filterAllButton.classList.add('active');
  filterIncompleteButton.classList.remove('active');
  filterCompletedButton.classList.remove('active');

  getItems(query(itemsCollectionRef, orderBy('time', 'desc')));
};

// 未完了（checked は false）
filterIncompleteButton.onclick = () => {
  currentFilter = 'incomplete';
  console.log('【フィルター】', currentFilter);

  filterAllButton.classList.remove('active');
  filterIncompleteButton.classList.add('active');
  filterCompletedButton.classList.remove('active');

  getItems(
    query(
      itemsCollectionRef,
      where('checked', '==', false),
      orderBy('time', 'desc'),
    ),
  );
};

// 完了（checked は true）
filterCompletedButton.onclick = () => {
  currentFilter = 'completed';
  console.log('【フィルター】', currentFilter);

  filterAllButton.classList.remove('active');
  filterIncompleteButton.classList.remove('active');
  filterCompletedButton.classList.add('active');

  getItems(
    query(
      itemsCollectionRef,
      where('checked', '==', true),
      orderBy('time', 'desc'),
    ),
  );
};

// ToDoの追加
const formAddItem = document.querySelector('#form-add-todo');

formAddItem.onsubmit = async (event) => {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);
  const itemContent = formData.get('todo-title');

  // Todoの'items'に保存する情報
  const data = {
    checked: false,
    title: itemContent,
    time: new Date(),
  };

  try {
    const itemDocRef = await addDoc(itemsCollectionRef, data); // 保存
    console.log('【保存】新規ID：', itemDocRef.id);
    formAddItem.reset();

    currentFilter = 'all';
    filterAllButton.classList.add('active');
    filterIncompleteButton.classList.remove('active');
    filterCompletedButton.classList.remove('active');

    getItems(query(itemsCollectionRef, orderBy('time', 'desc'))); // 一覧の表示 + 並べ替え処理（データ保存直後）
  } catch (error) {
    console.log('【エラー】保存失敗：', error);
  }
};
