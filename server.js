const express = require('express');
const bodyParser = require('body-parser');
const fileUpload = require('express-fileupload');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;
const DATA_FILE = path.join(__dirname, 'products.json');
const UPLOAD_DIR = path.join(__dirname, 'public', 'uploads');

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Configuration
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.static('public'));
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(fileUpload());

// Data Management
let products = [];

function loadProducts() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const data = fs.readFileSync(DATA_FILE, 'utf8');
      products = JSON.parse(data);
      console.log('Products loaded from file');
    } else {
      // Default Initial Data
      products = [
        {
          id: 1,
          title: 'Wireless Noise-Canceling Headphones',
          category: 'Audio',
          original_price: 299.99,
          discounted_price: 249.99,
          available: true,
          image: null
        },
        {
          id: 2,
          title: 'Smart Fitness Watch Series 5',
          category: 'Wearables',
          original_price: 199.99,
          discounted_price: 159.99,
          available: true,
          image: null
        },
        {
          id: 3,
          title: 'Professional DSLR Camera',
          category: 'Cameras',
          original_price: 1200.00,
          discounted_price: 1050.00,
          available: true,
          image: null
        },
        {
          id: 4,
          title: 'Mechanical Gaming Keyboard',
          category: 'Accessories',
          original_price: 89.99,
          discounted_price: 69.99,
          available: true,
          image: null
        },
        {
          id: 5,
          title: '4K Ultra HD Monitor 27"',
          category: 'Monitors',
          original_price: 349.99,
          discounted_price: 299.99,
          available: false,
          image: null
        },
        {
          id: 6,
          title: '1TB Portable SSD Drive',
          category: 'Storage',
          original_price: 129.99,
          discounted_price: 99.99,
          available: true,
          image: null
        },
        {
          id: 7,
          title: 'USB-C Multi-Port Hub',
          category: 'Accessories',
          original_price: 45.00,
          discounted_price: 35.00,
          available: true,
          image: null
        },
        {
          id: 8,
          title: 'Smart Home Speaker Mini',
          category: 'Audio',
          original_price: 49.99,
          discounted_price: 29.99,
          available: true,
          image: null
        }
      ];
      saveProducts();
    }
  } catch (error) {
    console.error('Error loading products:', error);
    products = [];
  }
}

function saveProducts() {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(products, null, 2), 'utf8');
  } catch (error) {
    console.error('Error saving products:', error);
  }
}

function getNextId() {
  if (products.length === 0) return 1;
  return Math.max(...products.map(p => p.id)) + 1;
}

function deleteImage(imagePath) {
  if (imagePath) {
    const cleanPath = imagePath.startsWith('/') ? imagePath.substring(1) : imagePath;
    const fullPath = path.join(__dirname, 'public', cleanPath);
    if (fs.existsSync(fullPath)) {
      try { fs.unlinkSync(fullPath); } catch (err) { console.error(err); }
    }
  }
}

loadProducts();

//ROUTES

app.get('/add', (req, res) => {
  res.render('add-product');
});

app.post('/add', (req, res) => {
  try {
    const newProduct = {
      id: getNextId(),
      title: req.body.title,
      category: req.body.category,
      original_price: parseFloat(req.body.original_price),
      discounted_price: parseFloat(req.body.discounted_price),
      available: req.body.available === 'true',
      image: null
    };

    if (req.files && req.files.product_image) {
      const image = req.files.product_image;
      const imageName = Date.now() + '_' + image.name;
      const uploadPath = path.join(UPLOAD_DIR, imageName);

      image.mv(uploadPath, function (err) {
        if (err) return res.redirect('/?message=Upload failed&type=error');
        newProduct.image = '/uploads/' + imageName;
        products.push(newProduct);
        saveProducts();
        res.redirect('/?message=Product Added Successfully!&type=success');
      });
    } else {
      products.push(newProduct);
      saveProducts();
      res.redirect('/?message=Product Added Successfully!&type=success');
    }
  } catch (error) {
    res.redirect('/?message=Error: ' + error.message + '&type=error');
  }
});

app.get('/', (req, res) => {
  res.render('products-display', { 
    products: products, 
    message: req.query.message || '', 
    type: req.query.type || 'success' 
  });
});

app.get('/delete', (req, res) => {
  try {
    const productId = parseInt(req.query.id);
    const productIndex = products.findIndex(p => p.id === productId);
    
    if (productIndex !== -1) {
      if (products[productIndex].image) deleteImage(products[productIndex].image);
      products.splice(productIndex, 1);
      saveProducts();
      res.redirect('/?message=Product Deleted Successfully&type=success');
    } else {
      res.redirect('/?message=Product not found&type=error');
    }
  } catch (error) {
    res.redirect('/?message=' + error.message + '&type=error');
  }
});

app.get('/edit', (req, res) => {
  const product = products.find(p => p.id === parseInt(req.query.id));
  if (product) {
    res.render('edit-product', { product: product });
  } else {
    res.redirect('/?message=Product not found&type=error');
  }
});

app.post('/update', (req, res) => {
  try {
    if (!req.body) return res.redirect('/?message=Form data missing&type=error');
    
    const productId = parseInt(req.body.id);
    const productIndex = products.findIndex(p => p.id === productId);
    
    if (productIndex !== -1) {
      const oldImage = products[productIndex].image;
      products[productIndex] = {
        id: productId,
        title: req.body.title,
        category: req.body.category,
        original_price: parseFloat(req.body.original_price),
        discounted_price: parseFloat(req.body.discounted_price),
        available: req.body.available === 'true',
        image: oldImage
      };

      if (req.files && req.files.product_image) {
        if (oldImage) deleteImage(oldImage);
        const image = req.files.product_image;
        const imageName = Date.now() + '_' + image.name;
        const uploadPath = path.join(UPLOAD_DIR, imageName);

        image.mv(uploadPath, function (err) {
          if (err) return res.redirect('/?message=Upload failed&type=error');
          products[productIndex].image = '/uploads/' + imageName;
          saveProducts();
          res.redirect('/?message=Product Updated Successfully&type=success');
        });
      } else {
        saveProducts();
        res.redirect('/?message=Product Updated Successfully&type=success');
      }
    } else {
      res.redirect('/?message=Product not found&type=error');
    }
  } catch (error) {
    res.redirect('/?message=' + error.message + '&type=error');
  }
});

app.post('/remove-image', (req, res) => {
  try {
    const productIndex = products.findIndex(p => p.id === parseInt(req.body.id));
    if (productIndex !== -1 && products[productIndex].image) {
      deleteImage(products[productIndex].image);
      products[productIndex].image = null;
      saveProducts();
      res.json({ success: true, message: 'Image Removed' });
    } else {
      res.json({ success: false, message: 'No image or product found' });
    }
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
});

app.listen(PORT, () => {
  console.log('Server is running on http://localhost:' + PORT);
});