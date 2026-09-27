declare global {
    namespace Express {
        interface Request {
            user?: {
                id: string
                email: string
                iat?: number
                exp?: number
            }
            adminUser?: {
                id: string
                email: string
                name: string
                typ: "access" | "refresh"
                iat?: number
                exp?: number
            }
        }
    }
}

export {}