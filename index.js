const express = require('express');
const cors = require('cors')
require("dotenv").config();
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const app = express();

var admin = require("firebase-admin");

var serviceAccount = require("./firebase_private_key.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const port = 3000;
// middleware
app.use(cors());
app.use(express.json())

const firebaseToken = async(req,res,next)=>{
      const authorization = req.headers.authorization;
      if(!authorization){
        res.status(401).send({message : 'unauthorized access'})
      }
    
      const token = authorization.split(' ')[1];
        try{
           await admin.auth().verifyIdToken(token);
           next()

        }
        catch(err){
            res.status(401).send({message : 'unauthorized access'})

        }
      
  
}


app.get('/',(req,res)=>{
   res.send('Hello Word')
})



const uri = `mongodb+srv://${process.env.DB_User}:${process.env.DB_Pass}@cluster0.vybtxro.mongodb.net/?appName=Cluster0`;

const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});

async function run() {
    try {
        // await client.connect();
        // await client.db("admin").command({ ping: 1 });

        // console.log("✅Pinged your deployment. You successfully connected to MongoDB!");

        const modelDB = client.db('modelDB');
        const allModels = modelDB.collection('allModels');
        const downlaods = modelDB.collection('downlaods');

        app.post('/allModels', async(req,res)=>{
        const user = req.body;
        const result = await allModels.insertOne(user);
        res.send(result)})

        // find
        // findone
        app.get('/allModels', async(req,res)=>{
            const cursor = allModels.find();
            const result = await cursor.toArray();
            res.send(result)
        })

        app.get('/allModels/:id',firebaseToken,async(req,res)=>{
        const id = req.params.id;
            const query = {_id : new ObjectId(id)}
            const result = await allModels.findOne(query);
            res.send(result)
        })

        //PUT 
   //updateOne
   //updateMany
   app.put('/allModels/:id',async(req,res)=>{
    const id = req.params.id;
    const query = {_id : new ObjectId(id)};
    const updateData = req.body;
    const update = {
        $set : updateData
    }
    const result = await allModels.updateOne(query,update)
    res.send(result);
   })

//    delete
// deleteOne
//deleteMany

app.delete('/allModels/:id', async(req,res)=>{
    const id = req.params.id;
    const query = {_id : new ObjectId(id) }
    const result = allModels.deleteOne(query);
    res.send(result);
})

// get 
// find
app.get('/latest-models',async(req,res)=>{
    const result = await allModels.find().sort({created_at : -1 }).limit(6).toArray()
    res.send(result)
})

app.get('/myModels',firebaseToken,async(req,res)=>{
    const email = req.query.email;
    const result = await allModels.find({created_by : email}).toArray()
    res.send(result)
})

app.post('/downloads/:id',async(req,res)=>{
    const data = req.body;
    const id = req.params.id;
    const result = await downlaods.insertOne(data);
    const query = {_id : new ObjectId(id)};
    const update = {
        $inc : {
            downloads  : 1
        }
    }
    const downloadCounted = await allModels.updateOne(query, update)


    res.send({result, downloadCounted});
})
app.get('/downloads',firebaseToken,async(req,res)=>{
    const email = req.query.email;
    const result = await downlaods.find({download_by : email}).toArray();
    res.send(result);
})

app.get('/search',async(req,res)=>{
    const search_text = req.query.search;
    const result = await allModels.find({name : {$regex : search_text, $options : "i"}}).toArray()
    res.send(result)
})

        
  } finally {
    
    // await client.close();
  }
}
run().catch(console.dir);




app.listen(port,()=>{
    console.log('Server is running on port',3000)
})