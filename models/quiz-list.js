const quizContainer = document.getElementById("quizContainer");
const loader = document.getElementById("loader");
const emptyState = document.getElementById("emptyState");

const searchInput = document.getElementById("searchInput");
const difficultyFilter = document.getElementById("difficultyFilter");
const categoryButtons = document.querySelectorAll(".category-btn");

let quizzes = [];
let filteredQuizzes = [];

let selectedCategory = "All";


// Load Quizzes

async function loadQuizzes() {

    try {

        loader.style.display = "block";

        const response = await fetch("http://localhost:5000/api/quizzes");

        quizzes = await response.json();

        filteredQuizzes = quizzes;

        displayQuizzes(filteredQuizzes);

    }

    catch (err) {

        console.log(err);

        quizContainer.innerHTML = `
        <div class="col-12 text-center">
            <h3>Unable to load quizzes.</h3>
        </div>`;

    }

    finally {

        loader.style.display = "none";

    }

}

loadQuizzes();


// Display Cards

function displayQuizzes(data) {

    quizContainer.innerHTML = "";

    if (data.length === 0) {

        emptyState.classList.remove("d-none");

        return;

    }

    emptyState.classList.add("d-none");

    data.forEach(quiz => {

        let badge = "";

        if (quiz.difficulty === "Easy") {

            badge = "easy";

        }

        else if (quiz.difficulty === "Medium") {

            badge = "medium";

        }

        else {

            badge = "hard";

        }

        quizContainer.innerHTML += `

<div class="col-lg-4 col-md-6">

<div class="quiz-card">

<span class="trending">
🔥 Trending
</span>

<div class="favorite">

<i class="fa-regular fa-heart"></i>

</div>

<img
src="${quiz.image || 'images/default-quiz.jpg'}"
class="quiz-image">

<div class="quiz-body">

<h4 class="quiz-title">

${quiz.title}

</h4>

<p class="quiz-description">

${quiz.description || "No description available"}

</p>

<div class="quiz-meta">

<span>

<i class="fa-solid fa-clock"></i>

${quiz.duration || 20} min

</span>

<span>

<i class="fa-solid fa-circle-question"></i>

${quiz.questions ? quiz.questions.length : 0} Questions

</span>

</div>

<div class="mt-3">

<span class="${badge}">

${quiz.difficulty || "Easy"}

</span>

</div>

<p class="mt-3">

<i class="fa-solid fa-user"></i>

${quiz.teacher || "QuizWiz"}

</p>

<a
href="attempt-quiz.html?id=${quiz._id}"
class="btn btn-start">

▶ Start Quiz

</a>

</div>

</div>

</div>

`;

    });

}



// Search + Filters

function filterQuizzes() {

    const keyword = searchInput.value.toLowerCase();

    const difficulty = difficultyFilter.value;

    filteredQuizzes = quizzes.filter(quiz => {

        const titleMatch = quiz.title.toLowerCase().includes(keyword);

        const categoryMatch =

            selectedCategory === "All"

            ||

            quiz.category === selectedCategory;

        const difficultyMatch =

            difficulty === ""

            ||

            quiz.difficulty === difficulty;

        return titleMatch && categoryMatch && difficultyMatch;

    });

    displayQuizzes(filteredQuizzes);

}



// Search

searchInput.addEventListener("keyup", filterQuizzes);



// Difficulty

difficultyFilter.addEventListener("change", filterQuizzes);



// Categories

categoryButtons.forEach(btn => {

    btn.addEventListener("click", () => {

        categoryButtons.forEach(b =>

            b.classList.remove("active")

        );

        btn.classList.add("active");

        selectedCategory = btn.dataset.category;

        filterQuizzes();

    });

});



// Favourite Icon

document.addEventListener("click", function (e) {

    if (e.target.classList.contains("fa-heart")) {

        e.target.classList.toggle("fa-regular");

        e.target.classList.toggle("fa-solid");

        e.target.style.color = "red";

    }

});