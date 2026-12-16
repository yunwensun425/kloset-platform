const express = require('express');
const cors = require('cors');
const path = require('path');
const Datastore = require('nedb-promises');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// 建立 NeDB 資料庫檔案
const looksDb = Datastore.create({ filename: path.join(__dirname, 'looks.db'), autoload: true });
const designsDb = Datastore.create({ filename: path.join(__dirname, 'designs.db'), autoload: true });

// 初始化預設資料（若資料庫為空則自動填入）
async function seedDatabase() {
  const lookCount = await looksDb.count({});
  if (lookCount === 0) {
    await looksDb.insert([
      {
        author: '@mina_tokyo',
        heightWeight: '165cm / 48kg',
        styleTag: '#CleanFit',
        temp: '15°C - 20°C',
        occasion: '看展',
        image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=600&q=80',
        items: [
          { brand: 'LEMAIRE', name: 'Cropped Wool Jacket', price: 'NT$ 24,500', dupe: 'UNIQLO U 短版羊毛混紡外套 (NT$ 2,490)' },
          { brand: 'THE ROW', name: 'Pleated Wide Trousers', price: 'NT$ 31,000', dupe: 'GU 打褶寬褲 (NT$ 790)' }
        ],
        hangers: 128,
        flashes: 45,
        quickTags: { '#配色絕美': 18, '#比例超好': 32 }
      },
      {
        author: '@kai_seoul',
        heightWeight: '178cm / 66kg',
        styleTag: '#CityBoy',
        temp: '20°C - 25°C',
        occasion: '通勤',
        image: 'https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?auto=format&fit=crop&w=600&q=80',
        items: [
          { brand: 'WTAPS', name: 'Oversized Oxford Shirt', price: 'NT$ 7,800', dupe: 'MUJI 水洗牛津紡寬版襯衫 (NT$ 990)' },
          { brand: 'NEW BALANCE', name: '990v6 Grey', price: 'NT$ 8,680', dupe: 'NB 530 經典灰 (NT$ 2,980)' }
        ],
        hangers: 215,
        flashes: 89,
        quickTags: { '#求單品連結': 41, '#剪裁很有想法': 19 }
      },
      {
        author: '@chloe_paris',
        heightWeight: '170cm / 52kg',
        styleTag: '#千禧復古',
        temp: '15°C - 20°C',
        occasion: '約會',
        image: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=600&q=80',
        items: [
          { brand: 'MIUMIU', name: 'Distressed Leather Bomber', price: 'NT$ 98,000', dupe: 'ZARA 仿舊皮質飛行夾克 (NT$ 2,990)' }
        ],
        hangers: 342,
        flashes: 156,
        quickTags: { '#配色絕美': 64, '#比例超好': 51 }
      }
    ]);
  }

  const designCount = await designsDb.count({});
  if (designCount === 0) {
    await designsDb.insert([
      {
        title: '解構落肩廓形西裝外套',
        creator: '@studio_alex',
        garmentType: 'blazer',
        material: '燕麥羊毛呢',
        colorHex: '#C5A880',
        wants: 468,
        remixFrom: null
      },
      {
        title: '做舊水洗重磅短版衛衣',
        creator: '@yuna_lab',
        garmentType: 'hoodie',
        material: '重磅水洗丹寧',
        colorHex: '#2563EB',
        wants: 512,
        remixFrom: '@studio_alex'
      }
    ]);
  }
}
seedDatabase();

// API 1：取得穿搭列表（支援風格與氣溫篩選）
app.get('/api/looks', async (req, res) => {
  const { styleTag, temp } = req.query;
  const query = {};
  if (styleTag && styleTag !== 'ALL') query.styleTag = styleTag;
  if (temp && temp !== 'ALL') query.temp = temp;
  const data = await looksDb.find(query);
  res.json(data);
});

// API 2：新增穿搭貼文
app.post('/api/looks', async (req, res) => {
  const newLook = {
    author: req.body.author || '@guest_stylist',
    heightWeight: req.body.heightWeight || '168cm / 50kg',
    styleTag: req.body.styleTag || '#CleanFit',
    temp: req.body.temp || '15°C - 20°C',
    occasion: req.body.occasion || '日常',
    image: req.body.image || 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=600&q=80',
    items: [{ brand: req.body.brand || 'KLOSET ARCHIVE', name: req.body.itemName || '原創單品', price: 'NT$ 3,200', dupe: '同款平替推薦中' }],
    hangers: 1,
    flashes: 0,
    quickTags: { '#配色絕美': 1 }
  };
  const inserted = await looksDb.insert(newLook);
  res.json(inserted);
});

// API 3：衣架點讚互動
app.post('/api/looks/:id/hanger', async (req, res) => {
  const look = await looksDb.findOne({ _id: req.params.id });
  if (!look) return res.status(404).json({ error: 'Not found' });
  const updatedHangers = (look.hangers || 0) + 1;
  await looksDb.update({ _id: req.params.id }, { $set: { hangers: updatedHangers } });
  res.json({ hangers: updatedHangers });
});

// API 4：取得工作室原創設計與投票
app.get('/api/designs', async (req, res) => {
  const data = await designsDb.find({});
  res.json(data);
});

app.post('/api/designs', async (req, res) => {
  const created = await designsDb.insert({
    title: req.body.title,
    creator: req.body.creator || '@you',
    garmentType: req.body.garmentType || 'tee',
    material: req.body.material || '有機純棉',
    colorHex: req.body.colorHex || '#141414',
    wants: 1,
    remixFrom: req.body.remixFrom || null
  });
  res.json(created);
});

app.post('/api/designs/:id/want', async (req, res) => {
  const design = await designsDb.findOne({ _id: req.params.id });
  if (!design) return res.status(404).json({ error: 'Not found' });
  const updatedWants = (design.wants || 0) + 1;
  await designsDb.update({ _id: req.params.id }, { $set: { wants: updatedWants } });
  res.json({ wants: updatedWants });
});

app.listen(PORT, () => {
  console.log(`KLOSET Server running at http://localhost:${PORT}`);
});
