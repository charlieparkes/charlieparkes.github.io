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
