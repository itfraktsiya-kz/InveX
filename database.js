// database.js
const fs = require('fs');
const path = require('path');

class JsonDatabase {
  constructor() {
    this.dataPath = path.join(__dirname, 'data');
    this.initDatabase();
  }

  // Инициализация базы данных
  initDatabase() {
    if (!fs.existsSync(this.dataPath)) {
      fs.mkdirSync(this.dataPath);
    }

    // Создаем коллекции если их нет
    const collections = ['users', 'startups', 'mentors', 'courses'];
    collections.forEach(collection => {
      const filePath = path.join(this.dataPath, `${collection}.json`);
      if (!fs.existsSync(filePath)) {
        fs.writeFileSync(filePath, JSON.stringify([], null, 2));
      }
    });

    // Инициализируем курсы при первом запуске
    this.initCourses();
  }

  // Инициализация курсов
  initCourses() {
    const courses = this.getCollection('courses');
    if (courses.length === 0) {
      const initialCourses = [
        {
          id: "1",
          number: "01",
          title: "Startup School — Astana Hub",
          description: "Курс по запуску стартапа с нуля",
          language: "RU",
          price: "~9990 ₸",
          studentPrice: "~1990 ₸ (до 23 лет)",
          image: "https://tse4.mm.bing.net/th/id/OIP.kVfmbuMmhympVg6iU1l0uwAAAA?w=400&h=200&rs=1&pid=ImgDetMain&o=7&rm=3",
          link: "https://astanahub.com/ru/l/startupschool",
          category: "Полный курс",
          platform: "Astana Hub"
        },
        {
          id: "2",
          number: "02",
          title: "Stepik — предпринимательство",
          description: "Интерактивные курсы по бизнес-основам",
          language: "RU",
          price: "Бесплатно",
          image: "https://static.tildacdn.com/tild3237-6335-4932-a538-383365376633/stepik_logotype_blac.svg",
          link: "https://stepik.org/",
          category: "Основы",
          platform: "Stepik",
          isFree: true
        },
        {
          id: "3",
          number: "03",
          title: "Wizape — венчурное предпринимательство",
          description: "Курсы по финансированию стартапов",
          language: "RU",
          price: "Бесплатно",
          image: "https://wizape.com/logo.png",
          link: "https://wizape.com/",
          category: "Финансы",
          platform: "Wizape",
          isFree: true
        },
        {
          id: "4",
          number: "01",
          title: "Coursera — Entrepreneurship",
          description: "Free introductory courses on entrepreneurship",
          language: "EN",
          price: "Free (audit)",
          studentPrice: "$30-$60 for certificate",
          image: "https://logos-world.net/wp-content/uploads/2023/08/Coursera-Logo.jpg",
          link: "https://www.coursera.org/courses?query=entrepreneurship",
          category: "Introductory",
          platform: "Coursera"
        }
      ];
      this.saveCollection('courses', initialCourses);
    }
  }

  // Получить всю коллекцию
  getCollection(name) {
    const filePath = path.join(this.dataPath, `${name}.json`);
    try {
      const data = fs.readFileSync(filePath, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      console.error(`Error reading ${name}:`, error);
      return [];
    }
  }

  // Сохранить коллекцию
  saveCollection(name, data) {
    const filePath = path.join(this.dataPath, `${name}.json`);
    try {
      fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
      return true;
    } catch (error) {
      console.error(`Error saving ${name}:`, error);
      return false;
    }
  }

  // Найти по ID
  findById(collection, id) {
    const data = this.getCollection(collection);
    return data.find(item => item.id === id || item._id === id);
  }

  // Найти по условию
  findOne(collection, query) {
    const data = this.getCollection(collection);
    return data.find(item => {
      for (let key in query) {
        if (item[key] !== query[key]) return false;
      }
      return true;
    });
  }

  // Найти все по условию
  find(collection, query = {}) {
    const data = this.getCollection(collection);
    if (Object.keys(query).length === 0) return data;
    
    return data.filter(item => {
      for (let key in query) {
        if (item[key] !== query[key]) return false;
      }
      return true;
    });
  }

  // Создать запись
  create(collection, data) {
    const items = this.getCollection(collection);
    const newItem = {
      _id: Date.now().toString(),
      ...data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    items.push(newItem);
    this.saveCollection(collection, items);
    return newItem;
  }

  // Обновить запись
  update(collection, id, updateData) {
    const items = this.getCollection(collection);
    const index = items.findIndex(item => item._id === id || item.id === id);
    
    if (index === -1) return null;
    
    items[index] = {
      ...items[index],
      ...updateData,
      updatedAt: new Date().toISOString()
    };
    
    this.saveCollection(collection, items);
    return items[index];
  }

  // Удалить запись
  delete(collection, id) {
    const items = this.getCollection(collection);
    const filtered = items.filter(item => item._id !== id && item.id !== id);
    this.saveCollection(collection, filtered);
    return true;
  }

  // Поиск с фильтрацией
  query(collection, filters = {}, sort = {}, limit = 100, skip = 0) {
    let items = this.getCollection(collection);
    
    // Применяем фильтры
    Object.keys(filters).forEach(key => {
      if (filters[key] && filters[key] !== 'all') {
        items = items.filter(item => item[key] === filters[key]);
      }
    });
    
    // Применяем сортировку
    if (Object.keys(sort).length > 0) {
      const [sortKey, sortOrder] = Object.entries(sort)[0];
      items.sort((a, b) => {
        if (sortOrder === -1) {
          return (b[sortKey] || 0) - (a[sortKey] || 0);
        }
        return (a[sortKey] || 0) - (b[sortKey] || 0);
      });
    }
    
    // Применяем пагинацию
    return items.slice(skip, skip + limit);
  }
}

module.exports = new JsonDatabase();