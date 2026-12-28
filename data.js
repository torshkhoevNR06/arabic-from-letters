// Source: «Три проекта AI Developer», page 12. Keep this list in source order.
const LETTERS = [
  ['ا','Алиф',false],['ب','Ба',true],['ت','Та',true],['ث','Са',true],
  ['ج','Джим',true],['ح','Ха',true],['خ','Хо',true],['د','Даль',false],
  ['ذ','Заль',false],['ر','Ра',false],['ز','Зайн',false],['س','Син',true],
  ['ش','Шин',true],['ص','Сод',true],['ض','Дод',true],['ط','То',true],
  ['ظ','Зо',true],['ع','Айн',true],['غ','Гайн',true],['ف','Фа',true],
  ['ق','Каф',true],['ك','Кяф',true],['ل','Лям',true],['م','Мим',true],
  ['ن','Нун',true],['ه','Ха лёгкая',true],['و','Вав',false],['ي','Йа',true]
].map(([char,name,joinsNext],id) => ({
  id, char, name, joinsNext,
  // Tatweel makes the joining position visible even in a single-character sample.
  initial: joinsNext ? char + 'ـ' : char,
  medial: joinsNext ? 'ـ' + char + 'ـ' : 'ـ' + char,
  final: 'ـ' + char
}));

const WORDS = [
  ['باب','дверь'],['بيت','дом'],['كتاب','книга'],['قلم','ручка'],
  ['شمس','солнце'],['قمر','луна'],['ماء','вода'],['خبز','хлеб'],
  ['مسجد','мечеть'],['مدرسة','школа']
].map(([arabic,translation]) => ({arabic,translation,parts:[...arabic]}));

const SIMILAR = [
  'ب ت ث ن ي','ج ح خ','د ذ','ر ز','س ش','ص ض','ط ظ','ع غ','ف ق'
].map(group => group.split(' '));
