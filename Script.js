const page = document.body.dataset.page;

if (page === "login") {
  const username = document.querySelector("#username");
  const password = document.querySelector("#password");
  const form = document.querySelector("#loginForm");

  form.addEventListener("submit", function(event) {
    event.preventDefault();

    const apiURL = "https://sheetdb.io/api/v1/ht89moqbijlwo"; // 🔁 Replace with your own SheetDB URL

    fetch(apiURL)
      .then(response => response.json())
      .then(users => {
        const userFound = users.find(user => 
          user.username === username.value && user.password === password.value
        );

        if (userFound) {
          localStorage.setItem("loginUser", userFound.username);
          window.location.href = "index2.html";
        } else {
          alert("Invalid username or password!");
        }
      })
      .catch(error => {
        console.error("Error:", error);
        alert("Login failed. Try again.");
      });
  });
}


if (page === "todo") {
  const apiURL = "https://sheetdb.io/api/v1/mt1beni2ogj6p";
  const tasklist = [];
  const listelement = document.querySelector("#tasklist");
  const StatusText = document.querySelector("#status");
  const currentUser = localStorage.getItem("loginUser");

  if (!currentUser) {
    alert("⚠️ Please login first!");
    window.location.href = "login.html";
  }

  const Recognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
  Recognition.continuous = false;
  Recognition.lang = "en-US";

  Recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript.toLowerCase().trim();
    StatusText.innerText = `🎧 Heard: "${transcript}"`;

    if (transcript.startsWith("new task")) {
      const taskText = transcript.replace("new task", "").trim();
      if (taskText) addTask(taskText);
    } else if (transcript.startsWith("delete task")) {
      const index = parseInt(transcript.split(" ")[2]) - 1;
      if (!isNaN(index)) deleteTask(index);
    } else if (transcript.startsWith("complete task")) {
      const index = parseInt(transcript.split(" ")[2]) - 1;
      if (!isNaN(index)) completeTask(index);
    }
  };

  document.getElementById("btn").addEventListener("click", () => {
    StatusText.innerText = "🎙️ Listening...";
    Recognition.start();
  });

  function generateID() {
    return Date.now().toString();
  }

  function addTask(taskText) {
    const newTask = {
      custom_id: generateID(),
      user: currentUser,
      task: taskText,
      status: "pending"
    };

    tasklist.push(newTask);
    renderTasks();

    fetch(apiURL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: [newTask] })
    })
    .then(() => {
      StatusText.innerText = `✅ Task "${taskText}" added`;
    })
    .catch(() => StatusText.innerText = "❌ Error adding task");
  }

  function completeTask(index) {
    const task = tasklist[index];
    if (!task || !task.custom_id) return;

    task.status = "done";
    renderTasks();

    fetch(`${apiURL}/custom_id/${task.custom_id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: { status: "done" } })
    })
    .then(() => {
      StatusText.innerText = `✔️ Task "${task.task}" marked as done`;
    })
    .catch(() => StatusText.innerText = "❌ Error updating task");
  }

  function deleteTask(index) {
    const task = tasklist[index];
    if (!task || !task.custom_id) return;

    tasklist.splice(index, 1);
    renderTasks();

    fetch(`${apiURL}/custom_id/${task.custom_id}`, {
      method: "DELETE"
    })
    .then(() => {
      StatusText.innerText = `🗑️ Task "${task.task}" deleted`;
    })
    .catch(() => StatusText.innerText = "❌ Error deleting task");
  }

  function loadTasks() {
    fetch(`${apiURL}/search?user=${currentUser}`)
    .then(res => res.json())
    .then(data => {
      tasklist.length = 0;
      tasklist.push(...data);
      renderTasks();
    })
    .catch(() => StatusText.innerText = "❌ Failed to load tasks");
  }

  function renderTasks() {
    listelement.innerHTML = "";
    tasklist.forEach((task, index) => {
      const li = document.createElement("li");
      li.innerText = `${index + 1}. ${task.task} ${task.status === "done" ? "✅" : "❌"}`;
      listelement.appendChild(li);
    });
  }

  window.onload = loadTasks;
  window.completeTask = completeTask;
  window.deleteTask = deleteTask;
}
