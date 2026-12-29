(function () {
	function plural(count, word) {
		return count + " " + word + (count === 1 ? "" : "s");
	}

	function formatElapsed(baseTimestamp) {
		var start = new Date(baseTimestamp * 1000);
		var now = new Date();
		var years = now.getUTCFullYear() - start.getUTCFullYear();
		var months = now.getUTCMonth() - start.getUTCMonth();

		if (months < 0) {
			years -= 1;
			months += 12;
		}

		if (years < 0) {
			return "";
		}

		if (years === 0) {
			return plural(months, "month");
		}

		if (months === 0) {
			return plural(years, "year");
		}

		return plural(years, "year") + " " + plural(months, "month");
	}

	var nodes = document.querySelectorAll(".kids-age");
	for (var i = 0; i < nodes.length; i++) {
		var el = nodes[i];
		var baseTimestamp = parseInt(el.getAttribute("data-base-timestamp"), 10);
		if (!(baseTimestamp > 0)) {
			continue;
		}
		el.textContent = formatElapsed(baseTimestamp);
	}
})();

(function () {
	// Published $100 example on this page: $338 college, $8130 retirement.
	// College is 7% annual compounding for 18 years (age 18): 1.07^18 = 3.37993,
	// so $100 becomes $338.
	// Retirement is 7% annual compounding for 65 years (age 65): 1.07^65 = 81.2728,
	// so $100 becomes $8127, which the original page published as $8130.
	// Sentence amounts and the age-18 / age-65 markers scale linearly from those
	// published $100 figures so they stay consistent with each other: $100 still
	// prints $338 and $8130. Chart bars use the same 7% rate:
	// value(age) = gift * 1.07^age for ages 0 through 65.
	var ANNUAL_RATE = 1.07;
	var COLLEGE_AGE = 18;
	var RETIREMENT_AGE = 65;
	var MAX_AGE = 65;
	var BASE_GIFT = 100;
	var COLLEGE_AT_100 = 338;
	var RETIREMENT_AT_100 = 8130;
	var GIFT_MAX = 1000000;
	var BAR_MAX_PX = 56;

	var input = document.getElementById("kids-gift-amount");
	var collegeNode = document.querySelector("[data-kids-college]");
	var retirementNode = document.querySelector("[data-kids-retirement]");
	var growth = document.querySelector(".kids-growth");
	var barsWrap = document.querySelector(".kids-growth-bars");
	var markersWrap = document.querySelector(".kids-growth-markers");

	if (!input || !collegeNode || !retirementNode || !growth || !barsWrap || !markersWrap) {
		return;
	}

	var lastValidGift = BASE_GIFT;
	var bars = [];
	var markerAmounts = {};

	function parseGift(raw) {
		var text = String(raw).replace(/[^0-9.]/g, "");
		if (!text) {
			return null;
		}

		var firstDot = text.indexOf(".");
		if (firstDot !== -1) {
			text = text.slice(0, firstDot + 1) + text.slice(firstDot + 1).replace(/\./g, "");
		}

		var amount = parseFloat(text);
		if (!(amount > 0) || amount !== amount || !isFinite(amount)) {
			return null;
		}

		if (amount > GIFT_MAX) {
			return GIFT_MAX;
		}

		return amount;
	}

	function formatDollars(amount) {
		return "$" + Math.round(amount);
	}

	function collegeValue(gift) {
		return gift * (COLLEGE_AT_100 / BASE_GIFT);
	}

	function retirementValue(gift) {
		return gift * (RETIREMENT_AT_100 / BASE_GIFT);
	}

	function valueAtAge(gift, age) {
		return gift * Math.pow(ANNUAL_RATE, age);
	}

	function resizeInput(value) {
		var width = String(value).replace(/[^0-9.]/g, "").length;
		input.style.width = Math.max(width, 2) + "ch";
	}

	function setMarker(age, amount) {
		if (markerAmounts[age]) {
			markerAmounts[age].textContent = formatDollars(amount);
		}
	}

	function buildChart() {
		var maxValue = valueAtAge(1, MAX_AGE);
		var age;

		for (age = 0; age <= MAX_AGE; age++) {
			var bar = document.createElement("span");
			bar.className = "kids-growth-bar";
			var minHeight = (age === COLLEGE_AGE || age === RETIREMENT_AGE) ? 4 : 2;
			bar.style.height = Math.max((valueAtAge(1, age) / maxValue) * BAR_MAX_PX, minHeight) + "px";
			if (age === COLLEGE_AGE || age === RETIREMENT_AGE) {
				bar.className += " is-marker";
			}
			barsWrap.appendChild(bar);
			bars.push(bar);
		}

		function addMarker(age, alignEnd) {
			var marker = document.createElement("div");
			marker.className = "kids-growth-marker" + (alignEnd ? " is-end" : "");
			if (!alignEnd) {
				marker.style.left = ((age + 0.5) / (MAX_AGE + 1) * 100) + "%";
			}

			var amount = document.createElement("span");
			amount.className = "kids-growth-amount";
			marker.appendChild(amount);

			var ageLabel = document.createElement("span");
			ageLabel.className = "kids-growth-age";
			ageLabel.textContent = String(age);
			marker.appendChild(ageLabel);

			var tick = document.createElement("span");
			tick.className = "kids-growth-tick";
			marker.appendChild(tick);

			markersWrap.appendChild(marker);
			markerAmounts[age] = amount;
		}

		addMarker(COLLEGE_AGE, false);
		addMarker(RETIREMENT_AGE, true);
	}

	function render(gift) {
		collegeNode.textContent = formatDollars(collegeValue(gift));
		retirementNode.textContent = formatDollars(retirementValue(gift));
		setMarker(COLLEGE_AGE, collegeValue(gift));
		setMarker(RETIREMENT_AGE, retirementValue(gift));
		barsWrap.setAttribute(
			"aria-label",
			"Projected gift value from age 0 through 65. Age 18 is " +
				formatDollars(collegeValue(gift)) +
				" towards college. Age 65 is " +
				formatDollars(retirementValue(gift)) +
				" towards retirement."
		);
	}

	function applyFromInput(commit) {
		var parsed = parseGift(input.value);
		if (parsed === null) {
			input.setAttribute("aria-invalid", "true");
			if (commit) {
				input.value = String(lastValidGift);
				resizeInput(input.value);
				input.removeAttribute("aria-invalid");
			}
			return;
		}

		input.removeAttribute("aria-invalid");
		lastValidGift = parsed;
		if (commit || parsed === GIFT_MAX) {
			input.value = String(parsed);
		}
		resizeInput(input.value);
		render(parsed);
	}

	buildChart();
	growth.className += " is-ready";
	resizeInput(input.value);
	applyFromInput(true);

	input.addEventListener("input", function () {
		applyFromInput(false);
	});

	input.addEventListener("change", function () {
		applyFromInput(true);
	});

	input.addEventListener("blur", function () {
		applyFromInput(true);
	});
})();
