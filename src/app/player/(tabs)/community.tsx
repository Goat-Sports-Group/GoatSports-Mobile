import { CommunityScreen } from '@/presentation/screens/client/community-screen';import{router}from'expo-router';
export default function CommunityRoute(){return <CommunityScreen onFeature={key=>router.push(`/player/${key}` as never)}/>}
