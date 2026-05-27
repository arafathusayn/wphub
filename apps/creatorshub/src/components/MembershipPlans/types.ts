export interface MembershipPlan {
  id: number;
  name: string;
  monthly: { price: string; hours: string };
  quarterly: { price: string; hours: string };
  features: string[];
  highlighted: boolean;
  image: string;
}
