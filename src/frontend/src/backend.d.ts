import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface ServiceSelection {
    specialInstructions?: string;
    serviceId: bigint;
    quantityKg: number;
}
export interface StaffAssignment {
    pickupScheduled: bigint;
    staffId: Principal;
    orderId: bigint;
    deliveryScheduled: bigint;
}
export interface Service {
    id: bigint;
    name: string;
    pricePerKg: number;
    description: string;
}
export interface LaundryOrder {
    id: bigint;
    contactInfo: {
        name: string;
        phone: string;
    };
    customer: Principal;
    statusHistory: Array<StatusUpdate>;
    deliveryTime: bigint;
    staffAssigned?: Principal;
    address: Address;
    pickupTime: bigint;
    services: Array<ServiceSelection>;
    currentStatus: OrderStatus;
}
export interface StatusUpdate {
    status: OrderStatus;
    comment?: string;
    timestamp: bigint;
}
export interface UserProfile {
    name: string;
    email: string;
    address: Address;
    phone: string;
}
export interface Address {
    street: string;
    city: string;
    instructions?: string;
    zipcode: string;
}
export enum OrderStatus {
    pending = "pending",
    outForDelivery = "outForDelivery",
    pickedUp = "pickedUp",
    delivered = "delivered",
    inProcess = "inProcess"
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    addService(service: Service): Promise<void>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    assignStaffToOrder(orderId: bigint, staffId: Principal): Promise<void>;
    createOrder(servicesSelected: Array<ServiceSelection>, pickupTime: bigint, deliveryTime: bigint, address: Address, contactInfo: {
        name: string;
        phone: string;
    }): Promise<bigint>;
    getAllOrders(): Promise<Array<LaundryOrder>>;
    getCallerOrders(): Promise<Array<LaundryOrder>>;
    getCallerUserProfile(): Promise<UserProfile>;
    getCallerUserRole(): Promise<UserRole>;
    getOrder(orderId: bigint): Promise<LaundryOrder>;
    getOrderStatusHistory(orderId: bigint): Promise<Array<StatusUpdate>>;
    getServices(): Promise<Array<Service>>;
    getStaffAssignments(staffId: Principal): Promise<Array<StaffAssignment>>;
    getUserProfile(user: Principal): Promise<UserProfile>;
    initialize(): Promise<void>;
    isCallerAdmin(): Promise<boolean>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    searchOrdersByDate(timestamp: bigint): Promise<Array<LaundryOrder>>;
    searchOrdersByStatus(status: OrderStatus): Promise<Array<LaundryOrder>>;
    updateOrderStatus(orderId: bigint, newStatus: OrderStatus, comment: string | null): Promise<void>;
    updateService(service: Service): Promise<void>;
}
