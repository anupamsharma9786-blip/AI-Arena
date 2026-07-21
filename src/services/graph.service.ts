import { StateGraph, StateSchema, type GraphNode, START, END , type CompiledStateGraph} from "@langchain/langgraph";
import z from 'zod'
import { mistralModel, cohereModel, geminiModel } from "./model.service.js";
import { createAgent, HumanMessage, providerStrategy } from "langchain";

const state = new StateSchema({
    problem: z.string().default(""),
    solution_1: z.string().default(""),
    solution_2: z.string().default(""),
    judge: z.object({
        solution_1_score: z.number().default(0),
        solution_2_score: z.number().default(0),
        solution_1_feedback: z.string().default(""),
        solution_2_feedback: z.string().default("")

    })
})

const solutionNode: GraphNode<typeof state> = async (state) => {
    const [mistralResponse, cohereResponse] = await Promise.all([
        mistralModel.invoke(state.problem),
        cohereModel.invoke(state.problem),
    ])

    return {
        solution_1: mistralResponse.text,
        solution_2: cohereResponse.text
    }
}

const judeNode: GraphNode<typeof state> = async (state) => {
    const { problem, solution_1, solution_2 } = state

    const judge = createAgent({
        model: geminiModel,
        responseFormat: providerStrategy(z.object({
            solution_1_score: z.number().min(0).max(10),
            solution_2_score: z.number().min(0).max(10),
            solution_1_feedback: z.string(),
            solution_2_feedback: z.string()
        })),
        systemPrompt: `You are a judge that will evaluate two solutions to a problem. Please provide a score between 0 and 10 for each solution, along with feedback explaining your reasoning.`

    })

    console.log(solution_2)
    console.log(solution_1)

    const judgeResponse = await judge.invoke({
        messages: [
            new HumanMessage(`
                problem: ${problem},
                solution_1: ${solution_1},
                solution_2: ${solution_2},
                `)
        ]
        
    })

    console.log(judgeResponse)
        
    const {
        solution_1_score,
        solution_2_score,
        solution_1_feedback,
        solution_2_feedback
    } = judgeResponse.structuredResponse

    return {
        judge: {
            solution_1_score,
            solution_2_score,
            solution_1_feedback,
            solution_2_feedback
        }
    }
}

const graph = new StateGraph(state)
    .addNode("solution", solutionNode)
    .addNode("judgeNode", judeNode)
    .addEdge(START,"solution")
    .addEdge("solution", "judgeNode")
    .addEdge("judgeNode", END)
    .compile()


export default async function runGraph(problem: string){
    const result = await graph.invoke({
        problem: problem
    })
    
    return result
}