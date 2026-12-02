import{FeedScreen}from'@/presentation/screens/client/feed-screen';import{router}from'expo-router';export default function Route(){return <FeedScreen onBack={()=>router.back()}/>}
