document.getElementById("quizForm")
.addEventListener("submit", async function(e){

    e.preventDefault();

    const title = document.getElementById("title").value;
    const description = document.getElementById("description").value;

    const token = localStorage.getItem("token");

    const response = await fetch("/api/quizzes", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + token
        },
        body: JSON.stringify({
            title,
            description
        })
    });

    const data = await response.json();

    alert("Quiz Created Successfully");
});