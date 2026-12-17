import {neon} from '@neondatabase/serverless'
import {readFileSync} from 'node:fs'
const sql=neon(process.env.DATABASE_URL)
for(const query of readFileSync('schema.sql','utf8').split(';'))if(query.trim())await sql.query(query)
console.log('Schema ready')
