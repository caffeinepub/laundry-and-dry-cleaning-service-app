import Text "mo:core/Text";
import Array "mo:core/Array";
import Order "mo:core/Order";
import Iter "mo:core/Iter";
import Map "mo:core/Map";
import Time "mo:core/Time";
import List "mo:core/List";
import Runtime "mo:core/Runtime";
import Int "mo:core/Int";
import Principal "mo:core/Principal";
import MixinAuthorization "authorization/MixinAuthorization";
import AccessControl "authorization/access-control";

actor {
  // TYPES
  type Address = {
    street : Text;
    city : Text;
    zipcode : Text;
    instructions : ?Text;
  };

  module Address {
    public func compare(addr1 : Address, addr2 : Address) : Order.Order {
      Text.compare(addr1.street, addr2.street);
    };
  };

  type UserProfile = {
    name : Text;
    phone : Text;
    email : Text;
    address : Address;
  };

  type Service = {
    id : Nat;
    name : Text;
    pricePerKg : Float;
    description : Text;
  };

  type ServiceSelection = {
    serviceId : Nat;
    quantityKg : Float;
    specialInstructions : ?Text;
  };

  type OrderStatus = {
    #pending;
    #pickedUp;
    #inProcess;
    #outForDelivery;
    #delivered;
  };

  type StatusUpdate = {
    status : OrderStatus;
    timestamp : Int;
    comment : ?Text;
  };

  module StatusUpdate {
    public func compareByTimestamp(update1 : StatusUpdate, update2 : StatusUpdate) : Order.Order {
      Int.compare(update1.timestamp, update2.timestamp);
    };
  };

  type LaundryOrder = {
    id : Nat;
    customer : Principal;
    services : [ServiceSelection];
    pickupTime : Int;
    deliveryTime : Int;
    address : Address;
    contactInfo : { name : Text; phone : Text };
    statusHistory : [StatusUpdate];
    currentStatus : OrderStatus;
    staffAssigned : ?Principal;
  };

  type StaffAssignment = {
    orderId : Nat;
    staffId : Principal;
    pickupScheduled : Int;
    deliveryScheduled : Int;
  };

  // DATA STRUCTURES
  let userProfiles = Map.empty<Principal, UserProfile>();
  let services = Map.empty<Nat, Service>();
  let orders = Map.empty<Nat, LaundryOrder>();
  let staffAssignments = Map.empty<Nat, StaffAssignment>();
  var nextOrderId = 1;
  let accessControlState = AccessControl.initState();

  include MixinAuthorization(accessControlState);

  // Initialize default services (should be admin-only)
  public shared ({ caller }) func initialize() : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admin can initialize services");
    };

    let defaultServices = [
      {
        id = 1;
        name = "Laundry";
        pricePerKg = 2.5;
        description = "Washing and drying";
      },
      {
        id = 2;
        name = "Dry Cleaning";
        pricePerKg = 5.0;
        description = "Dry cleaning service";
      },
      {
        id = 3;
        name = "Ironing";
        pricePerKg = 1.5;
        description = "Ironing of clothes";
      },
      {
        id = 4;
        name = "Express Service";
        pricePerKg = 4.0;
        description = "Same-day service (+50% surcharge)";
      },
    ];
    for (service in defaultServices.values()) {
      services.add(service.id, service);
    };
  };

  // USER MANAGEMENT
  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can update profiles");
    };
    userProfiles.add(caller, profile);
  };

  public query ({ caller }) func getCallerUserProfile() : async UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view profiles");
    };

    switch (userProfiles.get(caller)) {
      case (?profile) { profile };
      case (null) { Runtime.trap("Profile not found") };
    };
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async UserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    switch (userProfiles.get(user)) {
      case (?profile) { profile };
      case (null) { Runtime.trap("Profile not found") };
    };
  };

  // SERVICE MANAGEMENT
  public query ({ caller }) func getServices() : async [Service] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view services");
    };
    services.values().toArray();
  };

  public shared ({ caller }) func addService(service : Service) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can add services");
    };
    services.add(service.id, service);
  };

  public shared ({ caller }) func updateService(service : Service) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can update services");
    };
    if (not services.containsKey(service.id)) {
      Runtime.trap("Service not found");
    };
    services.add(service.id, service);
  };

  // ORDER MANAGEMENT
  public shared ({ caller }) func createOrder(
    servicesSelected : [ServiceSelection],
    pickupTime : Int,
    deliveryTime : Int,
    address : Address,
    contactInfo : { name : Text; phone : Text }
  ) : async Nat {
    // Require user role for creating orders
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can place orders");
    };

    let orderId = nextOrderId;
    nextOrderId += 1;

    let initialStatus : StatusUpdate = {
      status = #pending;
      timestamp = Time.now();
      comment = ?"Order created";
    };

    let newOrder : LaundryOrder = {
      id = orderId;
      customer = caller;
      services = servicesSelected;
      pickupTime;
      deliveryTime;
      address;
      contactInfo;
      statusHistory = [initialStatus];
      currentStatus = #pending;
      staffAssigned = null;
    };

    orders.add(orderId, newOrder);
    orderId;
  };

  public query ({ caller }) func getOrder(orderId : Nat) : async LaundryOrder {
    switch (orders.get(orderId)) {
      case (null) { Runtime.trap("Order not found") };
      case (?order) {
        // Only allow access to own orders unless admin
        if (caller != order.customer and not AccessControl.isAdmin(accessControlState, caller)) {
          Runtime.trap("Unauthorized: Can only view your own orders");
        };
        order;
      };
    };
  };

  public query ({ caller }) func getCallerOrders() : async [LaundryOrder] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view orders");
    };
    let callerOrders = orders.values().filter(
      func(order) { order.customer == caller }
    );
    callerOrders.toArray();
  };

  public query ({ caller }) func getAllOrders() : async [LaundryOrder] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can view all orders");
    };
    orders.values().toArray();
  };

  public shared ({ caller }) func updateOrderStatus(orderId : Nat, newStatus : OrderStatus, comment : ?Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can update orders");
    };

    switch (orders.get(orderId)) {
      case (null) { Runtime.trap("Order not found") };
      case (?order) {
        let statusUpdate : StatusUpdate = {
          status = newStatus;
          timestamp = Time.now();
          comment;
        };

        let newStatusHistory = order.statusHistory.concat([statusUpdate]);
        let updatedOrder : LaundryOrder = {
          id = order.id;
          customer = order.customer;
          services = order.services;
          pickupTime = order.pickupTime;
          deliveryTime = order.deliveryTime;
          address = order.address;
          contactInfo = order.contactInfo;
          statusHistory = newStatusHistory;
          currentStatus = newStatus;
          staffAssigned = order.staffAssigned;
        };

        orders.add(orderId, updatedOrder);
      };
    };
  };

  public query ({ caller }) func getOrderStatusHistory(orderId : Nat) : async [StatusUpdate] {
    switch (orders.get(orderId)) {
      case (null) { Runtime.trap("Order not found") };
      case (?order) {
        // Only allow access to own orders unless admin
        if (caller != order.customer and not AccessControl.isAdmin(accessControlState, caller)) {
          Runtime.trap("Unauthorized: Can only view your own orders");
        };
        order.statusHistory;
      };
    };
  };

  // STAFF ASSIGNMENT
  public shared ({ caller }) func assignStaffToOrder(orderId : Nat, staffId : Principal) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can assign staff");
    };

    switch (orders.get(orderId)) {
      case (null) { Runtime.trap("Order not found") };
      case (?order) {
        let updatedOrder : LaundryOrder = {
          id = order.id;
          customer = order.customer;
          services = order.services;
          pickupTime = order.pickupTime;
          deliveryTime = order.deliveryTime;
          address = order.address;
          contactInfo = order.contactInfo;
          statusHistory = order.statusHistory;
          currentStatus = order.currentStatus;
          staffAssigned = ?staffId;
        };

        orders.add(orderId, updatedOrder);

        let staffAssignment : StaffAssignment = {
          orderId;
          staffId;
          pickupScheduled = order.pickupTime;
          deliveryScheduled = order.deliveryTime;
        };

        staffAssignments.add(orderId, staffAssignment);
      };
    };
  };

  public query ({ caller }) func getStaffAssignments(staffId : Principal) : async [StaffAssignment] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can view assignments");
    };

    let filteredAssignments = List.empty<StaffAssignment>();
    for ((_, assignment) in staffAssignments.entries()) {
      if (assignment.staffId == staffId) {
        filteredAssignments.add(assignment);
      };
    };
    filteredAssignments.toArray();
  };

  // ORDER SEARCH & FILTER (Admin)
  public query ({ caller }) func searchOrdersByStatus(status : OrderStatus) : async [LaundryOrder] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can search orders");
    };
    orders.values().toArray().filter(func(order) { order.currentStatus == status });
  };

  public query ({ caller }) func searchOrdersByDate(timestamp : Int) : async [LaundryOrder] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can search orders");
    };
    orders.values().toArray().filter(func(order) { order.pickupTime <= timestamp and order.deliveryTime >= timestamp });
  };
};
