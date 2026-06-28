const calculateSLA = (category)=>{

 const slaMap = {

  sanitation:24,
  roads:72,
  water:48

 }

 const hours = slaMap[category] || 48

 const deadline = new Date()

 deadline.setHours(deadline.getHours()+hours)

 return deadline

}

export default calculateSLA
