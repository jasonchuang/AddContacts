// 船和陸軍仍使用戰鬥原有的節點，保留各自的行軍、受擊和退場效果。
module.exports = function arrangeField(field, city, modern) {
  const wall = field.querySelector('.bwall');
  if (modern) {
    wall.classList.add('factory');
    if (city && city.defense < 300) wall.classList.add('damaged');
    for (const part of ['chimney', 'shed', 'depot']) {
      const building = document.createElement('div');
      building.className = part;
      wall.prepend(building);
    }
  }
  if (!city?.port && !field.querySelector('.u-navy')) return;
  field.classList.add('coast');
  for (const army of field.querySelectorAll('.units')) {
    const ships = army.querySelectorAll('.u-navy');
    if (!ships.length) continue;
    const fleet = document.createElement('div');
    fleet.className = 'fleet';
    const rows = Math.ceil(ships.length / 11);
    fleet.style.setProperty('--rows', rows);
    fleet.style.setProperty('--cols', Math.ceil(ships.length / rows));
    fleet.append(...ships);
    army.append(fleet);
  }
};
