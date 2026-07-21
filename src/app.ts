import express from "express"
import runGraph from "./services/graph.service.js"

const app = express()

app.use(express.json())

app.get("/",async (req,res)=>{
    const result = await runGraph("what is capital of india in 10 words")
    res.json({
        result
    })
})



export default app