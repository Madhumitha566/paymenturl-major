import express from 'express'
import { createTenant,getTenant,deleteTenant,updateTenant } from '../controllers/authtenants.js'
const router=express.Router()

router.post('/createtenant',createTenant)
router.get('/gettenant',getTenant)
router.delete('/deleteuser/:id',deleteTenant)
router.put('/updateuser/:id',updateTenant)

export default router
