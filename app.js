const express = require("express");
const app= express();
const mongoose = require("mongoose");
const path = require("path");
const methodOverride = require("method-override");
const Listing = require("./models/listing.js");
const ejsMate = require("ejs-mate");
const wrapAsync = require("./util/wrapasync.js");
const ExpressError = require("./util/ExpressError.js");
const {listingSchema} = require("./schema.js");
let port = 8080;

app.set("view engine","ejs");
app.set("views",path.join(__dirname,"views"));
app.use(express.urlencoded({extended : true}));
app.use(methodOverride("_method"));
app.engine("ejs",ejsMate);
app.use(express.static(path.join(__dirname,"/public")));

main().then((res)=>{
    console.log(res);
}).catch((err)=>console.log(err));

async function main() {
    await mongoose.connect("mongodb://127.0.0.1:27017/wanderlust");
};

app.get("/",(req,res)=>{
    console.log("working");
    res.send("root path");
});

const validateSchema = (req,res,next) => {
    let {error} = listingSchema.validate(req.body);
    if(error) {
        let errMsg = error.details.map((el) => el.message).join(',');
        throw new ExpressError(400,errMsg);
    }
    else{
        next();
    }
}

//step 1 - sending get request to find all-listing data from DB 
app.get("/listings",wrapAsync(async (req,res)=>{
    const allListings = await Listing.find({});
    res.render("listings/index.ejs",{allListings});
}));

//step3 - sending get req to create new listing
app.get("/listings/new",(req,res)=>{
    res.render("listings/new.ejs");
});

//step 2 - sending get req to show listing details according to id
app.get("/listings/:id",wrapAsync(async (req,res)=>{
    let {id} = req.params;
    const listing = await Listing.findById(id);
    res.render("listings/show.ejs",{listing});
}));

//step 4 - sending post req to post newly created listing
app.post("/listings",
    wrapAsync(async(req,res)=>{
        let result = listingSchema.validate(req.body);
        console.log(result);
        if(result.error){
            throw new ExpressError(400,result.error.details);
        }
    let {title,description,image,price,location,country} = req.body;
    const newListing = new Listing(req.body.listing);
    await newListing.save();
    res.redirect("/listings");
})
);
//step 5 - sending a get req to edit listing
app.get("/listings/:id/edit",wrapAsync(async(req,res)=>{
    let {id} = req.params;
    const listing = await Listing.findById(id);
    res.render("listings/edit.ejs",{listing});
}));

//step 6 - sending put req to Update the listing data
app.put("/listings/:id",wrapAsync(async(req,res)=>{
    if(!req.body.listing){
            throw new ExpressError(400,"Send valid data for listing");
        }
    let {id} = req.params;
    await Listing.findByIdAndUpdate(id, { ...req.body.listing });
  res.redirect(`/listings/${id}`);
}));

//step 7 - sending del req to del a post

app.delete("/listings/:id",wrapAsync(async(req,res)=>{
    let {id} = req.params;
    let deletedListing = await Listing.findByIdAndDelete(id);
    res.redirect("/listings");
}));

app.listen(port,()=>{
    console.log("listening to port 8080");
});

// 404 Catch-all (No path string needed)
app.use((req, res, next) => {
    next(new ExpressError(404, "Page Not Found!"));
});

//Error handler
app.use(( err, req, res, next)=>{
     let {statusCode= 500  ,  message = "something went wrong" } = err;
     res.status(statusCode).render("listings/error.ejs",{message});
});