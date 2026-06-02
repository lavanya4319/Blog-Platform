const API = "https://blog-platform-1-v2yh.onrender.com/api";
let currentUser = null;
let postsData = [];

function getToken() {
    return localStorage.getItem("token");
}

function authHeaders() {
    const token = getToken();
    return {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` })
    };
}

async function handleResponse(res) {
    let data;
    try {
        data = await res.json();
    } catch {
        data = {};
    }

    if (!res.ok) {
        throw new Error(data.message || "Request failed");
    }

    return data;
}

async function fetchJson(url, options = {}) {
    try {
        const res = await fetch(url, {
            mode: "cors",
            ...options
        });
        return await handleResponse(res);
    } catch (err) {
        if (err.message === "Failed to fetch" || err.message.includes("NetworkError")) {
            throw new Error(`Cannot reach backend at ${API}. Make sure the backend server is running on port 5000.`);
        }
        throw err;
    }
}

function showError(elementId, message) {
    const element = document.getElementById(elementId);
    if (element) {
        element.textContent = message;
        setTimeout(() => {
            element.textContent = "";
        }, 5000);
    } else {
        alert(message);
    }
}

async function redirectIfLoggedIn() {
    if (getToken()) {
        window.location = "dashboard.html";
    }
}

async function ensureAuth() {
    const token = getToken();
    if (!token) {
        window.location = "login.html";
        return;
    }

    try {
        currentUser = await handleResponse(
            await fetch(`${API}/auth/me`, {
                headers: authHeaders()
            })
        );

        const welcome = document.getElementById("welcome");
        if (welcome) {
            welcome.textContent = `Welcome, ${currentUser.name}`;
        }
    } catch (err) {
        logout();
    }
}

function logout() {
    localStorage.removeItem("token");
    window.location = "login.html";
}

async function register() {
    const data = {
        name: document.getElementById("name").value.trim(),
        email: document.getElementById("email").value.trim(),
        password: document.getElementById("password").value
    };

    try {
        console.log("Register request to", `${API}/auth/register`);
        const result = await fetchJson(`${API}/auth/register`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        });
        alert(result.message);
        window.location = "login.html";
    } catch (err) {
        console.error("Register error", err);
        showError("error", err.message || "Network error. Is the backend running?");
    }
}

async function login() {
    const data = {
        email: document.getElementById("email").value.trim(),
        password: document.getElementById("password").value
    };

    try {
        console.log("Login request to", `${API}/auth/login`);
        const result = await fetchJson(`${API}/auth/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        });
        localStorage.setItem("token", result.token);
        window.location = "dashboard.html";
    } catch (err) {
        console.error("Login error", err);
        showError("error", err.message || "Network error. Is the backend running?");
    }
}

async function createPost() {
    const title = document.getElementById("title").value.trim();
    const content = document.getElementById("content").value.trim();

    if (!title || !content) {
        showError("message", "Title and content are required.");
        return;
    }

    try {
        console.log("Create post request to", `${API}/posts`);
        await fetchJson(`${API}/posts`, {
            method: "POST",
            headers: authHeaders(),
            body: JSON.stringify({ title, content })
        });

        document.getElementById("title").value = "";
        document.getElementById("content").value = "";
        getPosts();
    } catch (err) {
        showError("message", err.message || "Network error. Is the backend running?");
    }
}

async function getPosts() {
    try {
        const posts = await fetchJson(`${API}/posts`);
        postsData = posts;

        let output = "";

        posts.forEach(post => {
            output += `
                <div class="post">
                    <div class="post-header">
                        <div>
                            <h3>${post.title}</h3>
                            <small>By ${post.author}</small>
                        </div>
                        ${currentUser && currentUser._id === post.authorId ? `
                            <div class="post-actions">
                                <button class="small" onclick="editPost('${post._id}')">Edit</button>
                                <button class="small danger" onclick="deletePost('${post._id}')">Delete</button>
                            </div>
                        ` : ""}
                    </div>
                    <p>${post.content}</p>
                    <div class="comments-section">
                        <h4>Comments</h4>
                        ${post.comments.length === 0 ? "<p class='muted'>No comments yet.</p>" : ""}
                        ${post.comments
                            .map(c => `
                                <div class="comment">
                                    <span><b>${c.user}:</b> ${c.text}</span>
                                    ${currentUser && (currentUser._id === c.userId || currentUser._id === post.authorId)
                                        ? `<button class="small danger" onclick="deleteComment('${post._id}', '${c._id}')">Delete</button>`
                                        : ""}
                                </div>
                            `)
                            .join("")}
                        <div class="comment-form">
                            <input type="text" id="comment-${post._id}" placeholder="Add a comment...">
                            <button onclick="addComment('${post._id}')">Comment</button>
                        </div>
                        <div class="error" id="comment-error-${post._id}"></div>
                    </div>
                </div>
            `;
        });

        document.getElementById("posts").innerHTML = output;
    } catch (err) {
        showError("message", err.message);
    }
}

async function addComment(postId) {
    const textElement = document.getElementById(`comment-${postId}`);
    const text = textElement ? textElement.value.trim() : "";

    if (!text) {
        showError(`comment-error-${postId}`, "Comment text is required.");
        return;
    }

    try {
        await fetchJson(`${API}/posts/${postId}/comment`, {
            method: "POST",
            headers: authHeaders(),
            body: JSON.stringify({ text })
        });
        getPosts();
    } catch (err) {
        showError(`comment-error-${postId}`, err.message);
    }
}

async function editPost(postId) {
    const post = postsData.find(p => p._id === postId);
    if (!post) {
        showError("message", "Post not found.");
        return;
    }

    const title = prompt("Edit title", post.title);
    const content = prompt("Edit content", post.content);

    if (!title || !content) {
        return;
    }

    try {
        await fetchJson(`${API}/posts/${postId}`, {
            method: "PUT",
            headers: authHeaders(),
            body: JSON.stringify({ title: title.trim(), content: content.trim() })
        });
        getPosts();
    } catch (err) {
        showError("message", err.message);
    }
}

async function deletePost(postId) {
    if (!confirm("Delete this post?")) {
        return;
    }

    try {
        await fetchJson(`${API}/posts/${postId}`, {
            method: "DELETE",
            headers: authHeaders()
        });
        getPosts();
    } catch (err) {
        showError("message", err.message);
    }
}

async function deleteComment(postId, commentId) {
    if (!confirm("Delete this comment?")) {
        return;
    }

    try {
        await fetchJson(`${API}/posts/${postId}/comment/${commentId}`, {
            method: "DELETE",
            headers: authHeaders()
        });
        getPosts();
    } catch (err) {
        showError("message", err.message);
    }
}