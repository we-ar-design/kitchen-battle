// 공통 선 색과 요리사 그림. 표정은 0 자신만만, 1 승리, 2 패배입니다.
const INK = '#1c1b22';
const chefImg = (team, mood = 0) => `<img src="img/${team}-${mood}.webp" alt="${TEAMS[team].name} 요리사" draggable="false">`;
